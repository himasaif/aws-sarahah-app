import { Router } from "express";
import * as messageService from "./services/message.services.js";
import { errorHandler } from "../../middleware/error-handling-middleware.js";
import { validationMiddleware } from "../../middleware/validation-middelware.js";
import { MessageSchema } from "../../validators/message.schema.js"; // ✅ المسار الصحيح

const messageController = Router();

// 📩 إرسال رسالة جديدة
messageController.post(
  "/send",
  validationMiddleware(MessageSchema),
  errorHandler(messageService.sendMessageService)
);

// 📬 جلب كل الرسائل
messageController.get(
  "/all",
  errorHandler(messageService.getMessagesService)
);

// 📫 جلب رسائل مستخدم معيّن
messageController.get(
  "/user/:userId",
  errorHandler(messageService.getMessagesByUserIdService)
);

// ✏️ تعديل نص الرسالة
messageController.patch(
  "/update/:messageId",
  validationMiddleware(MessageSchema),
  errorHandler(messageService.updateMessageService)
);

// ✅ تحديد الرسالة كمقروءة
messageController.patch(
  "/mark-read/:messageId",
  errorHandler(messageService.markAsReadService)
);

// 🗑️ حذف الرسالة (Soft Delete)
messageController.delete(
  "/delete/:messageId",
  errorHandler(messageService.deleteMessageService)
);

export default  messageController ;
