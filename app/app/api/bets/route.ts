import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "../../../config/mongodb";
import { Bet, User } from "../../../models/item";

export async function POST(request: NextRequest) {
  const { guess, wagerAmount, winningBet, betCategory, username } =
    await request.json();

  // Basic validation
  if (
    typeof guess !== "string" ||
    typeof wagerAmount !== "number" ||
    typeof winningBet !== "boolean" ||
    typeof betCategory !== "string"
  ) {
    return NextResponse.json(
      {
        message:
          "Invalid payload: expected { guess: string, wagerAmount: number, winningBet: boolean, betCategory: string }",
      },
      { status: 400 }
    );
  }

  await connectMongoDB();

  // ============================================
  //  USER + TOKEN BALANCE LOGIC
  // ============================================

  let user = null;

  if (username) {
    user = await User.findOne({ username });

    if (!user) {
      return NextResponse.json(
        { message: `User ${username} not found` },
        { status: 404 }
      );
    }

    // Default token balance
    if (user.token_balance == null) {
      user.token_balance = 100;
      await user.save();
    }

    // Ensure the user has enough tokens to wager
    if (user.token_balance < wagerAmount) {
      return NextResponse.json(
        {
          message: `Insufficient tokens. You have ${user.token_balance}, but wagered ${wagerAmount}.`,
        },
        { status: 400 }
      );
    }

    // ============================================
    //  ANTI-SPAM CHECK: user cannot repeat betCategory within 5 minutes
    // ============================================

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Find a recent bet with same category by same user
    const recentDuplicate = await Bet.findOne({
      betCategory: betCategory,
      _id: { $in: user.past_bets },
      createdAt: { $gte: fiveMinutesAgo },
    });

    if (recentDuplicate) {
      return NextResponse.json(
        {
          message: `You've already placed this bet in the last 5 minutes.`,
        },
        { status: 429 } // Too Many Requests
      );
    }
  }

  // ============================================
  //  CREATE BET ENTRY
  // ============================================

  const bet = await Bet.create({
    guess,
    wagerAmount,
    winningBet,
    betCategory,
  });

  // ============================================
  //  APPLY TOKEN CHANGES
  // ============================================

  if (user) {
    let newBalance = user.token_balance - wagerAmount;

    if (winningBet) {
      const winnings = wagerAmount * 3; // 3x multiplier
      newBalance += winnings;
    }

    user = await User.findOneAndUpdate(
      { username },
      {
        $push: { past_bets: bet._id },
        $set: { token_balance: newBalance },
      },
      { new: true }
    );
  }

  return NextResponse.json(
    {
      bet,
      message: "Bet recorded",
    },
    { status: 201 }
  );
}

export async function GET() {
  await connectMongoDB();
  const bets = await Bet.find();
  return NextResponse.json({ bets });
}
