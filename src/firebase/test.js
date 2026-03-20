import { db } from './config.js';
import { collection, getDocs } from 'firebase/firestore';

const testConnection = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'products'));
    console.log('✅ اتصال به Firebase موفق بود!');
    console.log('📦 تعداد محصولات:', querySnapshot.size);
  } catch (error) {
    console.error('❌ خطا در اتصال به Firebase:', error);
  }
};

testConnection(); 
