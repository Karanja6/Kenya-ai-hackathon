const jwt = require("jsonwebtoken");

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      farmerId: user.farmerId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
}
function generateRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id,
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "30d" }
  );
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
};