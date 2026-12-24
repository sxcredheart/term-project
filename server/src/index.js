import mongoose from 'mongoose';
import app from './app.js';
import { seedDishes } from './models.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI 환경 변수가 필요합니다. server/.env.example을 참고하세요.');
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await seedDishes();
} catch (err) {
  console.error('MongoDB 연결 실패:', err.message);
  process.exit(1);
}

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`서버 실행 중: http://localhost:${port}`));
