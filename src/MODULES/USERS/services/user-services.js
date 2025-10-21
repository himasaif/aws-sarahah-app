import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import { User } from "../../../DB/models/user-models.js";
import { Decryption } from "../../../UTILS/encryption-utils.js"; // غيّر المسار حسب مكان ملف التشفير عندك
import { compareSync, hashSync } from "bcrypt";
import { BlackListTokens } from "../../../DB/models/black-list-models.js";



export const getUserProfile =async (req, res) => {
  const { _id } = req.loggedUser;
   
  const user = await User.findById(_id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.status(200).json({
    success: true,
    message: "User profile fetched successfully",
    user,
  });
};

// ✅ Update user profile
export const updateProfile = async (req, res) => {

    const { _id } = req.loggedUser; // من الميدل وير
    const { username, email, age, phone } = req.body;

    // ✅ تحقق إن فيه حاجة تتحدث فعلاً
    if (!username && !email && !age && !phone) {
      return res
        .status(400)
        .json({ message: "Please provide at least one field to update" });
    }

    // ✅ تجهيز البيانات الجديدة
    const updatedData = {};
    if (username) updatedData.username = username;
    if (email) updatedData.email = email;
    if (age) updatedData.age = age;
    if (phone) updatedData.phone = phone;

    // ✅ تحديث المستخدم
    const updatedUser = await User.findByIdAndUpdate(_id, updatedData, {
      new: true,
      runValidators: true,
      select: "-password -__v",
    });

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ الرد النهائي
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser,
    });



};
export const updatePassword = async (req, res) => {
  console.log("✅ updatePassword function loaded");


    const { _id } = req.loggedUser;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // ✅ تحقق من البيانات
    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New password and confirm password do not match" });
    }

    // ✅ هات المستخدم
    const user = await User.findById(_id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // ✅ تحقق من الباسورد القديم
    const isMatch = compareSync(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Old password is incorrect" });
    }

    // ✅ حدّث كلمة المرور الجديدة (بعد التشفير)
    const hashedPassword = hashSync(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });

};




export const getAllUsers = async (req, res) => {

    const users = await User.find().select("-password -__v");

    res.status(200).json({
      success: true,
      message: "All users fetched successfully",
      count: users.length,
      users,
    });
};

export const deleteUser = async (req, res) => {
  const { _id } = req.loggedUser;

  const user = await User.findById(_id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // Soft delete (مش بنمسح المستخدم من DB)
  user.isdeleted = true;
  await user.save();

  res.status(200).json({
    success: true,
    message: "User deleted successfully (soft delete)",
  });
};
