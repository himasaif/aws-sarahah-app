import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    body: {
      type: String,
      required: [true, "Message body is required"],
      trim: true,
      maxLength: [500, "Message can't exceed 500 characters"],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Sender (ownerId) is required"],
    },
  receiverId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: false, // ✅ خليه اختياري
},

    isRead: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Message =
  mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
