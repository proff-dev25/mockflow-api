import {
  GraphQLBoolean,
  GraphQLFloat,
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
  GraphQLScalarType,
  Kind,
  type GraphQLFieldConfigMap,
  type GraphQLOutputType,
} from 'graphql';
import type { FieldSchema, InferredSchema, JsonObject, JsonValue, MockEndpoint } from '../types/index.js';
import { MockDataEngine } from '../services/mockDataEngine.js';

const GraphQLJSON = new GraphQLScalarType({
  name: 'JSON',
  description: 'Arbitrary JSON value',
  serialize: (value) => value,
  parseValue: (value) => value,
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING || ast.kind === Kind.BOOLEAN) return ast.value;
    if (ast.kind === Kind.INT || ast.kind === Kind.FLOAT) return Number(ast.value);
    if (ast.kind === Kind.NULL) return null;
    return null;
  },
});

function mapScalar(field: FieldSchema): GraphQLOutputType {
  switch (field.type) {
    case 'string':
      return field.nullable ? GraphQLString : new GraphQLNonNull(GraphQLString);
    case 'number':
      return field.nullable ? GraphQLFloat : new GraphQLNonNull(GraphQLFloat);
    case 'boolean':
      return field.nullable ? GraphQLBoolean : new GraphQLNonNull(GraphQLBoolean);
    default:
      return GraphQLJSON;
  }
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function buildGraphQLSchema(
  mock: MockEndpoint,
  engine: MockDataEngine,
): GraphQLSchema {
  const typeCache = new Map<string, GraphQLObjectType>();

  const buildObjectType = (
    name: string,
    field: FieldSchema,
  ): GraphQLObjectType => {
    if (typeCache.has(name)) return typeCache.get(name)!;

    const type = new GraphQLObjectType({
      name,
      fields: () => {
        const fields: GraphQLFieldConfigMap<JsonObject, unknown> = {};
        for (const [key, child] of Object.entries(field.properties ?? {})) {
          fields[key] = { type: resolveType(`${name}${capitalize(key)}`, child) };
        }
        if (Object.keys(fields).length === 0) {
          fields._empty = { type: GraphQLBoolean, resolve: () => true };
        }
        return fields;
      },
    });

    typeCache.set(name, type);
    return type;
  };

  const resolveType = (name: string, field: FieldSchema): GraphQLOutputType => {
    if (field.type === 'object') return buildObjectType(name, field);
    if (field.type === 'array') {
      const itemType = field.items
        ? resolveType(`${name}Item`, field.items)
        : GraphQLJSON;
      const list = new GraphQLList(itemType);
      return field.nullable ? list : new GraphQLNonNull(list);
    }
    return mapScalar(field);
  };

  const resource = capitalize(mock.schema.resourceName.replace(/[^a-zA-Z0-9]/g, '') || 'Resource');
  const rootType = resolveType(resource, mock.schema.root);

  const queryFields: GraphQLFieldConfigMap<unknown, unknown> = {
    health: {
      type: GraphQLString,
      resolve: () => 'ok',
    },
    meta: {
      type: new GraphQLObjectType({
        name: `${resource}Meta`,
        fields: {
          id: { type: new GraphQLNonNull(GraphQLID) },
          name: { type: new GraphQLNonNull(GraphQLString) },
          slug: { type: new GraphQLNonNull(GraphQLString) },
          resourceName: { type: new GraphQLNonNull(GraphQLString) },
          isCollection: { type: new GraphQLNonNull(GraphQLBoolean) },
          requestCount: { type: new GraphQLNonNull(GraphQLInt) },
        },
      }),
      resolve: () => ({
        id: mock.id,
        name: mock.name,
        slug: mock.slug,
        resourceName: mock.schema.resourceName,
        isCollection: mock.schema.isCollection,
        requestCount: mock.requestCount,
      }),
    },
  };

  if (mock.schema.isCollection) {
    queryFields.items = {
      type: rootType,
      args: {
        limit: { type: GraphQLInt },
        page: { type: GraphQLInt },
        q: { type: GraphQLString },
      },
      resolve: (_src, args) => {
        const query: Record<string, string> = {};
        if (args.limit != null) query.limit = String(args.limit);
        if (args.page != null) query.page = String(args.page);
        if (args.q) query.q = args.q;
        const result = engine.list(query);
        if (
          typeof result === 'object' &&
          result !== null &&
          !Array.isArray(result) &&
          'data' in result
        ) {
          return (result as { data: JsonValue }).data;
        }
        return result;
      },
    };

    queryFields.item = {
      type: GraphQLJSON,
      args: { id: { type: new GraphQLNonNull(GraphQLID) } },
      resolve: (_src, args) => engine.getById(String(args.id)) ?? null,
    };
  } else {
    queryFields.data = {
      type: rootType,
      resolve: () => engine.getData(),
    };
  }

  // Bag-of-arrays multi-resource: expose each collection as its own query field
  for (const resourceName of mock.resourceNames ?? []) {
    const safeName = resourceName.replace(/[^a-zA-Z0-9_]/g, '_') || 'resource';
    if (queryFields[safeName]) continue;

    const resourceField = mock.schema.root.properties?.[resourceName];
    let listType: GraphQLOutputType = new GraphQLList(GraphQLJSON);
    if (resourceField?.type === 'array' && resourceField.items) {
      const itemTypeName = `${capitalize(safeName)}Row`;
      listType = new GraphQLList(resolveType(itemTypeName, resourceField.items));
    }

    queryFields[safeName] = {
      type: listType,
      description: `Multi-resource collection "${resourceName}" (same data as /r/${resourceName})`,
      args: {
        limit: { type: GraphQLInt },
        q: { type: GraphQLString },
      },
      resolve: (_src, args) => {
        const bag = engine.getData();
        if (!bag || typeof bag !== 'object' || Array.isArray(bag)) return [];
        let rows = Array.isArray((bag as JsonObject)[resourceName])
          ? ([...(bag as JsonObject)[resourceName] as JsonValue[]])
          : [];
        if (args.q) {
          const needle = String(args.q).toLowerCase();
          rows = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
        }
        if (args.limit != null && Number(args.limit) >= 0) {
          rows = rows.slice(0, Number(args.limit));
        }
        return rows;
      },
    };
  }

  const mutationFields: GraphQLFieldConfigMap<unknown, unknown> = {
    replaceData: {
      type: GraphQLJSON,
      args: { payload: { type: new GraphQLNonNull(GraphQLJSON) } },
      resolve: (_src, args) => {
        engine.setData(args.payload as JsonValue);
        return engine.getData();
      },
    },
  };

  if (mock.schema.isCollection) {
    mutationFields.createItem = {
      type: GraphQLJSON,
      args: { payload: { type: new GraphQLNonNull(GraphQLJSON) } },
      resolve: (_src, args) => engine.create(args.payload as JsonValue),
    };
    mutationFields.updateItem = {
      type: GraphQLJSON,
      args: {
        id: { type: new GraphQLNonNull(GraphQLID) },
        payload: { type: new GraphQLNonNull(GraphQLJSON) },
      },
      resolve: (_src, args) =>
        engine.update(String(args.id), args.payload as JsonValue, false) ?? null,
    };
    mutationFields.deleteItem = {
      type: GraphQLBoolean,
      args: { id: { type: new GraphQLNonNull(GraphQLID) } },
      resolve: (_src, args) => engine.remove(String(args.id)),
    };
  }

  return new GraphQLSchema({
    query: new GraphQLObjectType({
      name: 'Query',
      fields: queryFields,
    }),
    mutation: new GraphQLObjectType({
      name: 'Mutation',
      fields: mutationFields,
    }),
  });
}


export function schemaSummary(schema: InferredSchema): string {
  return JSON.stringify(
    {
      resourceName: schema.resourceName,
      isCollection: schema.isCollection,
      rootType: schema.root.type,
    },
    null,
    2,
  );
}
