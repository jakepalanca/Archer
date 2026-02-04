import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectMongoDB from "../../../../config/mongodb";
import { Place } from "../../../../models/item";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const {
    name,
    description,
    hours,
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
    latitude,
    longitude,
    lat,
    lng,
    lon,
  } = await request.json();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  const streetName = streetNameRaw ?? streetnName;

  const latValue = latitude ?? lat;
  const lonValue = longitude ?? lon ?? lng;

  const update: Record<string, unknown> = {};
  const addIfDefined = (key: string, value: unknown) => {
    if (value !== undefined) update[key] = value;
  };

  if (latValue !== undefined) {
    const latNum = Number(latValue);
    if (Number.isNaN(latNum)) return NextResponse.json({ message: "Invalid latitude" }, { status: 400 });
    update.latitude = latNum;
  }

  if (lonValue !== undefined) {
    const lonNum = Number(lonValue);
    if (Number.isNaN(lonNum)) return NextResponse.json({ message: "Invalid longitude" }, { status: 400 });
    update.longitude = lonNum;
  }

  addIfDefined("name", name);
  addIfDefined("description", description);
  addIfDefined("hours", hours);
  addIfDefined("imageUrl", imageUrl);
  addIfDefined("category", category);
  addIfDefined("streetName", streetName);
  addIfDefined("streetNumber", streetNumber);
  addIfDefined("roomNumber", roomNumber);
  addIfDefined("city", city);
  addIfDefined("state", state);
  addIfDefined("postalCode", postalCode);
  addIfDefined("country", country);

  await connectMongoDB();
  const place = await Place.findByIdAndUpdate(id, update, { new: true, runValidators: true });

  if (!place) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  return NextResponse.json({ place }, { status: 200 });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  await connectMongoDB();
  const place = await Place.findById(id);

  if (!place) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  return NextResponse.json({ place }, { status: 200 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  await connectMongoDB();
  const deletedItem = await Place.findByIdAndDelete(id);

  if (!deletedItem) {
    return NextResponse.json({ message: "Item not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Item deleted" }, { status: 200 });
}
