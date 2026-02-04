import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "../../../../config/mongodb";
import { Bet, User } from "../../../../models/item";

export async function GET(request: NextRequest) {
    const username = request.nextUrl.searchParams.get("username");
    if (!username) {
        return NextResponse.json(
            { message: "Username is required" },
            { status: 400 }
        );
    }
    await connectMongoDB();
    const user = await User.findOne({ username }).populate("past_bets");
    if (!user) {
        return NextResponse.json(
            { message: "User not found" },
            { status: 404 }
        );
    }
    const pastBets = await Bet.find({ _id: { $in: user.past_bets } });
    return NextResponse.json({ bets: pastBets }, { status: 200 });
}