// src/main.js
import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

// احسب مسار الملف عشان نحدد مسار .env بدقة
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ حمّل .env هنا قبل أي imports تانية
config({ path: path.resolve(__dirname, "config/.dev.env") });

// ✅ بعد ما الـ env اتحمّل، نعمل dynamic import لكل حاجة بتعتمد عليه
const [
  { default: express },
  { default: connectionDB },
  { default: authRouter },
  { default: userRouter },
  { default: messageController },
  { globalErrorHandler },
] = await Promise.all([
  import("express"),
  import("./DB/connection_db.js"),
  import("./AUTH/auth.controller.js"),
  import("./MODULES/USERS/user.controller.js"),
  import("./MODULES/MESSAGE/message.controller.js"),
  import("./middleware/error-handling-middleware.js"),
]);

const bootstrap = async () => {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // (اختياري) لو شغال ورا Proxy/NGINX
  // app.set("trust proxy", 1);

  app.use(express.json());

  await connectionDB();

  app.get("/", (_req, res) => res.send("Sarahah API is running 🚀"));
  app.use("/auth", authRouter);
  app.use("/user", userRouter);
  app.use("/message", messageController);

  // لازم يكون آخر ميدل وير
  app.use(globalErrorHandler);

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

export default bootstrap;
