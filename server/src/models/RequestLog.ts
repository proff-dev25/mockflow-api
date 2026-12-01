import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const requestLogSchema = new Schema(
  {
    mockId: { type: String, required: true, index: true },
    method: { type: String, required: true },
    path: { type: String, required: true },
    statusCode: { type: Number, required: true },
    durationMs: { type: Number, required: true },
    simulatedDelayMs: { type: Number, default: 0 },
    errored: { type: Boolean, default: false },
    timedOut: { type: Boolean, default: false },
    userAgent: { type: String },
    scenario: { type: String },
    requestBody: { type: Schema.Types.Mixed },
    requestHeaders: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

requestLogSchema.index({ createdAt: -1 });

export type RequestLogDocument = InferSchemaType<typeof requestLogSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const RequestLogModel =
  mongoose.models.RequestLog || mongoose.model('RequestLog', requestLogSchema);
