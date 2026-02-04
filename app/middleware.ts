import { withAuth } from "next-auth/middleware";

export default withAuth(
  (req) => {
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const publicPaths = ["/", "/show-item", "/show-items", "/api/items"];
        if (publicPaths.includes(req.nextUrl.pathname)) return true;
        return !!token;
      },
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/api/bets/:path*",
    "/bets/:path*",
    "/protected/:path*",
  ],
};