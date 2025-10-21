import { User } from "../../../DB/models/user-models.js";
import Message from "../../../DB/models/message-model.js";

// ✅ إرسال رسالة جديدة
export const sendMessageService = async (req, res, next) => {
  const { body, ownerId, receiverId } = req.body;

  const user = await User.findById(ownerId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const message = await Message.create({ body, ownerId, receiverId });

  res.status(201).json({
    success: true,
    message: "Message sent successfully",
    data: message,
  });
};

// ✅ جلب كل الرسائل
export const getMessagesService = async (req, res) => {
  const messages = await Message.find().populate([
    {
      path: "ownerId",
      select: "username email",
    },
    {
      path: "receiverId",
      select: "username email",
    },
  ]);

  res.status(200).json({
    success: true,
    message: "All messages fetched successfully",
    data: messages,
  });
};

// ✅ جلب الرسائل الخاصة بمستخدم معيّن
export const getMessagesByUserIdService = async (req, res, next) => {
  const { userId } = req.params;
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const messages = await Message.find({
    $or: [{ ownerId: userId }, { receiverId: userId }],
  }).populate(["ownerId", "receiverId"]);

  res.status(200).json({
    success: true,
    message: "User messages fetched successfully",
    data: messages,
  });
};

// ✅ تحديد الرسالة كمقروءة
export const markAsReadService = async (req, res, next) => {
  const { messageId } = req.params;
  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: "Message not found" });
  }

  message.isRead = true;
  await message.save();

  res.status(200).json({
    success: true,
    message: "Message marked as read",
    data: message,
  });
};

// ✅ تعديل نص الرسالة
export const updateMessageService = async (req, res, next) => {
  const { messageId } = req.params;
  const { body } = req.body;

  const message = await Message.findByIdAndUpdate(
    messageId,
    { body },
    { new: true }
  );

  if (!message) {
    return res.status(404).json({ message: "Message not found" });
  }

  res.status(200).json({
    success: true,
    message: "Message updated successfully",
    data: message,
  });
};

// ✅ حذف الرسالة (Soft Delete)
export const deleteMessageService = async (req, res, next) => {
  const { messageId } = req.params;

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: "Message not found" });
  }

  message.isDeleted = true;
  await message.save();

  res.status(200).json({
    success: true,
    message: "Message deleted successfully",
  });
};
