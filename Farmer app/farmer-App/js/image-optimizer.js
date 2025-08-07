// Image optimization utility
function optimizeImage(file, maxWidth = 200, maxHeight = 200) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                
                // Calculate new dimensions
                if (width > height) {
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                // Convert to WebP format for better compression
                canvas.toBlob((blob) => {
                    resolve(blob);
                }, 'image/webp', 0.8); // 0.8 quality gives good balance
            };
            img.onerror = reject;
            img.src = event.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Usage in profile image upload
async function handleProfileImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        const optimizedBlob = await optimizeImage(file);
        const formData = new FormData();
        formData.append('profile_image', optimizedBlob, 'profile.webp');
        
        // Upload the optimized image
        // await uploadToServer(formData);
        
        // Update UI
        const avatar = document.querySelector('.avatar');
        avatar.src = URL.createObjectURL(optimizedBlob);
    } catch (error) {
        console.error('Error optimizing image:', error);
        alert('Error processing image. Please try again.');
    }
} 