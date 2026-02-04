export async function POST(request: Request) {
    const { systemID } = await request.json();

    const res = await fetch("https://passiogo.com/mapGetData.php?getStops=2&withOutdated=1&wBounds=1&buildNo=110&showBusInOos=0", {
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
