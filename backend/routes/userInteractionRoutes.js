// "use strict";
// const router = require("express").Router();
// const ctrl = require("../controllers/userInteractionController");
// const { verifyToken } = require("../middlewares/authMiddleware");

// router.post("/", verifyToken, ctrl.record);
// router.get("/me", verifyToken, ctrl.myHistory);

// module.exports = router;

"use strict";
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/UserInteractionController"); 
const { verifyToken } = require("../middlewares/authMiddleware"); 

// Path asli: /interactions/
router.post("/", verifyToken, ctrl.record);

// Path asli: /interactions/me
router.get("/me", verifyToken, ctrl.myHistory);

// Path asli: /interactions/admin
router.get("/admin", verifyToken, ctrl.getAdminInteractions);

// Path asli: /interactions/admin/:id
router.delete("/admin/:id", verifyToken, ctrl.deleteAdminInteraction);

module.exports = router;