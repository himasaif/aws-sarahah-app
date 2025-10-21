// MODULES/MESSAGE/validation/message.schema.js
import Joi from "joi";

export const MessageSchema = {
  body: Joi.object({
    body: Joi.string()
      .min(1)
      .max(500)
      .required()
      .messages({
        "string.empty": "Message content cannot be empty",
        "string.min": "Message must contain at least 1 character",
        "string.max": "Message cannot exceed 500 characters",
        "any.required": "Message body is required",
      }),

    ownerId: Joi.string()
      .required()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .messages({
        "string.empty": "Owner ID is required",
        "string.pattern.base": "Invalid ownerId format (must be a valid ObjectId)",
      }),

    receiverId: Joi.string()
      .required()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .messages({
        "string.empty": "Receiver ID is required",
        "string.pattern.base": "Invalid receiverId format (must be a valid ObjectId)",
      }),
  }),
};
