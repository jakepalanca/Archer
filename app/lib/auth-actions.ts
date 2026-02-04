'use server';

import { getServerSession } from "next-auth/next";
import { hash, compare } from "bcryptjs";
import connectMongoDB from "../config/mongodb";
import { User } from "../models/item";

export async function changePassword(currentPassword: string, newPassword: string) {
  const session = await getServerSession();
  
  if (!session?.user?.name) {
    throw new Error("Unauthorized");
  }

  await connectMongoDB();
  const user = await User.findOne({ username: session.user.name });
  
  if (!user) {
    throw new Error("User not found");
  }

  const isMatch = await compare(currentPassword, user.password);
  if (!isMatch) {
    throw new Error("Current password is incorrect");
  }

  user.password = await hash(newPassword, 12);
  await user.save();
}
