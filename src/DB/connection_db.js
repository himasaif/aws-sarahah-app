import mongoose from "mongoose";

const connectionDB = async () => {
  try {
    mongoose.set("strictQuery", false);
    await mongoose.connect(process.env.MONGO_URI);
    console.log("🟢 MongoDB Connected Successfully");
  } catch (error) {
    console.error("🔴 MongoDB Connection Failed:", error.message);
    process.exit(1); // أوقف السيرفر تمامًا لو فشل الاتصال
  }
};

export default connectionDB;
