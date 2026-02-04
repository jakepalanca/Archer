import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "../../../config/mongodb";
import { Place } from "../../../models/item";

export async function POST(request: NextRequest) {
  const {
    name,
    description,
    hours,
    latitude,
    longitude,
    imageUrl,
    category,
    streetName: streetNameRaw,
    streetnName,
    streetNumber,
    roomNumber,
    city,
    state,
    postalCode,
    country,
  } = await request.json();

  const streetName = streetNameRaw ?? streetnName;

  const latNum = Number(latitude);
  const lonNum = Number(longitude);

  if (!name || !description || Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    return NextResponse.json({ message: "Missing or invalid required fields for place" }, { status: 400 });
  }

  await connectMongoDB();
  const place = await Place.create({
    name,
    description,
    hours,
    latitude: latNum,
    longitude: lonNum,
    imageUrl,
    category,
    streetName,
    streetNumber,
    roomNumber,
    city,
    state,
    postalCode,
    country,
  });
  return NextResponse.json({ place }, { status: 201 });
}

export async function GET() {
  await connectMongoDB();
  const places = await Place.find();
  return NextResponse.json({ places });
}
