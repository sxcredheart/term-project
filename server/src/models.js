import mongoose from 'mongoose';
import { dishes } from './dishes.js';

const { Schema, model } = mongoose;

export const Dish = model('Dish', new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  emoji: String,
  category: { type: String, index: true },
  price: { type: Number, index: true },
  spicy: Number,
  weather: [String],
  moods: [String],
  minPeople: Number,
  maxPeople: Number,
  description: String,
}));

const favorite = new Schema({
  userId: { type: String, required: true },
  slug: { type: String, required: true },
}, { timestamps: true });
favorite.index({ userId: 1, slug: 1 }, { unique: true });
export const Favorite = model('Favorite', favorite);

const history = new Schema({
  userId: { type: String, required: true },
  slug: { type: String, required: true },
}, { timestamps: true });
history.index({ userId: 1, createdAt: -1 });
export const History = model('History', history);

// 서버가 시작될 때 기본 메뉴를 넣거나 최신 내용으로 갱신한다.
export async function seedDishes() {
  await Dish.bulkWrite(dishes.map((d) => ({
    updateOne: { filter: { slug: d.slug }, update: { $set: d }, upsert: true },
  })));
}
