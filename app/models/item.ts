// models/item.ts
import { randomUUID } from "crypto";
import mongoose, { Schema } from "mongoose";

interface ItemDocument extends mongoose.Document {
  title: string;
  number: number;
}

const ItemSchema = new Schema<ItemDocument>(
  {
    title: { type: String, required: true },
    number: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Item =
  mongoose.models.Item || mongoose.model<ItemDocument>("Item", ItemSchema);

const BetSchema = new Schema(
  {
    betID: { type: String, default: () => randomUUID(), required: true },
    guess: { type: String, required: true },
    wagerAmount: { type: Number, required: true },
    winningBet: { type: Boolean, required: true },
    betCategory: { type: String, required: true },
  },
  { timestamps: true }
);

export const Bet =
  mongoose.models.Bet || mongoose.model("Bet", BetSchema);

const UserSchema = new Schema(
  {
    userID: { type: String, default: () => randomUUID(), required: true },
    username: { type: String, required: true },
    email: { type: String, required: true },
    password: { type: String, required: true },
    trips: { type: Array, required: false },
    past_bets: { type: Array, required: false },
    token_balance: { type: Number, required: false, default: 100 },
  },
  { timestamps: true }
);

export const User =
  mongoose.models.User || mongoose.model("User", UserSchema);

const PlaceSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    hours: { type: String, required: false },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    imageUrl: { type: String, required: false },
    category: { type: String, required: false },
    streetName: { type: String, required: false, alias: "streetnName" },
    streetNumber: { type: Number, required: false },
    roomNumber: { type: Number, required: false },
    city: { type: String, required: false },
    state: { type: String, required: false },
    postalCode: { type: String, required: false },
    country: { type: String, required: false },
  },
  { timestamps: true }
);

export const Place =
  mongoose.models.Place || mongoose.model("Place", PlaceSchema);

export default Item;
