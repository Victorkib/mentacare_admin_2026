import jwt from "jsonwebtoken"
import asyncHandler from "./asyncHandler.js"
import dotenv from "dotenv"
import { adminRepository } from "../repositories/adminRepository.js"

dotenv.config()

const protect = asyncHandler(async (req, res, next) => {
  let token

  // Check for JWT in http-only cookie
  if (req.cookies.jwt) {
    token = req.cookies.jwt
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)

      const admin = await adminRepository.findById(decoded.id)
      if (!admin) {
        res.status(401)
        throw new Error("Not authorized, user not found")
      }
      req.user = {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
      }

      next()
    } catch (error) {
      console.error(error)
      res.status(401)
      throw new Error("Not authorized, token failed")
    }
  } else {
    res.status(401)
    throw new Error("Not authorized, no token")
  }
})

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403)
      throw new Error("Not authorized to access this route")
    }
    next()
  }
}

export { protect, authorize }
