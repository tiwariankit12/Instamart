import express from 'express';
import { getMyChats, getChatHistory, sendMessage } from '../controllers/chatController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // Ensure user is logged in to read or write messages

router.get('/', getMyChats);
router.get('/:receiverId', getChatHistory);
router.post('/', sendMessage);

export default router;
