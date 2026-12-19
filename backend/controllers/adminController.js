const Admin = require("../models/Admin");
const Agent = require("../models/Agent");
const Seller = require("../models/Seller");
const DeliveryPartner = require("../models/DeliveryPartner");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.loginAdmin = async (req, res) => {
  const { email, password } = req.body;
  console.log("Admin Login Request - Email:", email);
  
  const admin = await Admin.findOne({ email });
  if (!admin) {
    console.log("Admin not found in database for email:", email);
    return res.status(401).json({ error: "Admin not found" });
  }

  const match = await bcrypt.compare(password, admin.password);
  console.log("Password match result:", match);
  if (!match) {
    return res.status(401).json({ error: "Wrong password" });
  }

  const JWT_SECRET = process.env.JWT_SECRET || "supersecretjwtkeyforoscpetsdashboards";
  const token = jwt.sign(
    { id: admin._id, _id: admin._id, email: admin.email, role: "admin" },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
  const safeAdmin = { ...admin };
  delete safeAdmin.password;
  res.json({ token, admin: safeAdmin, user: safeAdmin, message: "Login successful" });
};

exports.addAgent = async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const newAgent = new Agent({ name, email, password: hash });
  await newAgent.save();
  res.json({ message: "Agent added successfully" });
};

exports.addSeller = async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const newSeller = new Seller({ name, email, password: hash });
  await newSeller.save();
  res.json({ message: "Seller added successfully" });
};

exports.addDeliveryPartner = async (req, res) => {
  const { name, email, password, phone } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const newDP = new DeliveryPartner({ name, email, password: hash, phone: phone || "" });
  await newDP.save();
  res.json({ message: "Delivery Partner added successfully" });
};
