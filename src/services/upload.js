export const uploadToImgBB = async (file) => {
  const formData = new FormData();
  formData.append('image', file);
  
  // کلید API تو
  const API_KEY = 'a59459911bab477922bb7da2f54eaf0a';
  
  try {
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${API_KEY}`, {
      method: 'POST',
      body: formData
    });
    
    const result = await response.json();
    console.log('نتیجه آپلود:', result);
    
    if (result.success) {
      return {
        url: result.data.url,
        displayUrl: result.data.display_url,
        thumbUrl: result.data.thumb?.url,
        deleteUrl: result.data.delete_url
      };
    } else {
      throw new Error('آپلود ناموفق بود');
    }
  } catch (error) {
    console.error('خطا:', error);
    return null;
  }
};