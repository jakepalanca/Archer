import { NextResponse } from "next/server";

export async function POST(request: Request) {
    const { systemID } = await request.json();

    const res = await fetch("https://passiogo.com/mapGetData.php?getBuses=2", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            s0: systemID,
            sA: 1,
        }),
    });

    const data = await res.json();

    return Response.json(data, {
        status: 200,
    });
}

export async function GET() {
  try {
    const res = await fetch(
      "https://passiogo.com/mapGetData.php?getBuses=231",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // Passio requires this body
        body: JSON.stringify({
          s0: 3994, // system id
          sA: 1,    // whatever this flag is in their API
        }),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      console.error("Passio fetch failed with status", res.status);
      const text = await res.text();
      console.error("Passio error body:", text);
      return NextResponse.json(
        { error: "Failed to fetch from Passio" },
        { status: 502 }
      );
    }

    // Now it should be real JSON, like your sample
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error fetching Passio bus data:", err);
    return NextResponse.json(
      { error: "Error fetching bus data" },
      { status: 500 }
    );
  }
}