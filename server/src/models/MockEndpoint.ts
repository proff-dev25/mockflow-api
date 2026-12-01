import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const latencySchema = new Schema(
  {
    delayMs: { type: Number, default: 0, min: 0, max: 30_000 },
    errorRate: { type: Number, default: 0, min: 0, max: 100 },
    timeoutRate: { type: Number, default: 0, min: 0, max: 100 },
  },
  { _id: false },
);

const scenarioSchema = new Schema(
  {
    id: String,
    name: String,
    statusCode: Number,
    body: Schema.Types.Mixed,
    headers: Schema.Types.Mixed,
    description: String,
  },
  { _id: false },
);

const mockEndpointSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    slug: { type: String, required: true, unique: true, index: true },
    schema: { type: Schema.Types.Mixed, required: true },
    sampleData: { type: Schema.Types.Mixed, required: true },
    latency: { type: latencySchema, default: () => ({}) },
    methods: {
      type: [String],
      default: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    requestCount: { type: Number, default: 0 },
    lastRequestedAt: { type: Date },
    tags: { type: [String], default: [] },
    isPublic: { type: Boolean, default: true },
    accessToken: { type: String, default: null },
    validateRequests: { type: Boolean, default: false },
    responseHeaders: { type: Schema.Types.Mixed, default: {} },
    scenarios: { type: [scenarioSchema], default: [] },
    defaultScenario: { type: String, default: null },
    customRoutes: { type: [Schema.Types.Mixed], default: [] },
    scriptRules: { type: [Schema.Types.Mixed], default: [] },
    rateLimitMax: { type: Number, default: null },
    resourceNames: { type: [String], default: [] },
  },
  { timestamps: true },
);

export type MockEndpointDocument = InferSchemaType<typeof mockEndpointSchema> & {
  _id: mongoose.Types.ObjectId;
  id: string;
};

export const MockEndpointModel =
  mongoose.models.MockEndpoint ||
  mongoose.model('MockEndpoint', mockEndpointSchema);
