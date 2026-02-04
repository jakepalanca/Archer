import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectMongoDB from "../../../config/mongodb";
import { User } from "../../../models/item";

export async function DELETE(request: NextRequest) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

    if (!token || !token.name) {
        return NextResponse.json(
            { message: "Unauthorized: user not authenticated" },
            { status: 401 }
        );
    }

    const username = token.name as string;
    
    await connectMongoDB();
    const user = await User.findOne({ username });

    if (!user) {
        return NextResponse.json(
            { message: `User ${username} not found` },
            { status: 404 }
        );
    }

    await User.deleteOne({ username });

    // Create response and clear NextAuth session cookies
    const response = NextResponse.json(
        { message: `User ${username} deleted successfully` },
        { status: 200 }
    );

    // Clear NextAuth.js session cookie
    response.cookies.set("next-auth.session-token", "", { maxAge: 0 });
    response.cookies.set("next-auth.csrf-token", "", { maxAge: 0 });
    response.cookies.set("__Secure-next-auth.session-token", "", { maxAge: 0 });

    return response;
}

