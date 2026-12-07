import mongoose, { Schema } from "mongoose";
import path from "path";

const userShema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  role: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    trim: true,
  },
  data: {
    type: String,
    default: "1",
  },
});

const User = mongoose.model("User", userShema);
export default User;
