import mongoose from "mongoose";

const blackListSchema = new mongoose.Schema(
  {
    tokenId: {
      type: String,
      required: true,
      unique: true,
    },
    expiryDate: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

export const BlackListTokens = mongoose.model(
  "BlackListTokens",
  blackListSchema
);
