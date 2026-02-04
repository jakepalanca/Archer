import { NextResponse } from "next/server";
import connectMongoDB from "@/config/mongodb";
import { User } from "@/models/item";
import { hash } from "bcryptjs";

export async function POST(req: Request) {
  try {
    await connectMongoDB();
    const { name, email, password } = await req.json();

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 400 }
      );
    }

    const hashed_password = await hash(password, 12);

    await User.create({
      username: name,
      email,
      password: hashed_password,
      trips: [],
      current_bets: [],
      past_bets: []
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
