const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const storage = require('../utils/storage');

async function createRatingCard(target, reviews) {
  const canvas = createCanvas(900, 550);
  const ctx = canvas.getContext('2d');

  // Arxa fon
  const gradient = ctx.createLinearGradient(0, 0, 900, 550);
  gradient.addColorStop(0, '#0f0c29');
  gradient.addColorStop(1, '#24243e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 900, 550);

  // Dekorativ xətt
  ctx.strokeStyle = '#ffcc00';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(900, 0);
  ctx.stroke();

  // Avatar
  try {
    const avatar = await loadImage(target.displayAvatarURL({ extension: 'png', size: 256 }));
    ctx.save();
    ctx.beginPath();
    ctx.arc(120, 150, 80, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, 40, 70, 160, 160);
    ctx.restore();

    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(120, 150, 80, 0, Math.PI * 2);
    ctx.stroke();
  } catch (e) {
    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.arc(120, 150, 80, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ad
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Sans';
  ctx.fillText(target.username, 230, 120);

  // Orta reytinq hesablanması
  const totalStars = reviews.reduce((a, b) => a + b.stars, 0);
  const avg = reviews.length > 0 ? (totalStars / reviews.length).toFixed(1) : '0.0';
  
  // Ulduzlar
  ctx.fillStyle = '#ffcc00';
  ctx.font = 'bold 50px Sans';
  ctx.fillText('⭐', 230, 190);
  
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 50px Sans';
  ctx.fillText(avg, 290, 190);

  // Şərh sayı
  ctx.fillStyle = '#a1a1a1';
  ctx.font = '22px Sans';
  ctx.fillText(`${reviews.length} rəy`, 230, 230);

  // Son 3 şərh
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Sans';
  ctx.fillText('📝 Son Rəylər', 60, 300);

  ctx.font = '18px Sans';
  let y = 340;
  const lastReviews = reviews.slice(-3).reverse();
  
  if (lastReviews.length === 0) {
    ctx.fillStyle = '#a1a1a1';
    ctx.fillText('Hələ heç bir rəy yoxdur.', 60, y);
  } else {
    for (const r of lastReviews) {
      if (y > 520) break;
      
      ctx.fillStyle = '#ffcc00';
      ctx.fillText('⭐'.repeat(r.stars), 60, y);
      
      ctx.fillStyle = '#ffffff';
      const shortComment = r.comment.length > 60 ? r.comment.substring(0, 60) + '...' : r.comment;
      ctx.fillText(`${r.authorTag}: ${shortComment}`, 180, y);
      
      y += 35;
    }
  }

  return canvas.toBuffer('image/png');
}

module.exports = {
  name: 'reytinq',
  aliases: ['puan', 'rating', 'reviews'],
  async execute(message, args, client, ctx) {
    const target = message.mentions.users.first() || message.author;
    
    const ratings = storage.load('ratings', {});
    const userData = ratings[target.id];
    
    if (!userData || !userData.reviews || userData.reviews.length === 0) {
      return message.reply(`❌ **${target.username}** üçün hələ heç bir reytinq yoxdur.`);
    }

    try {
      const buffer = await createRatingCard(target, userData.reviews);
      const attachment = new AttachmentBuilder(buffer, { name: 'reytinq.png' });

      const embed = new EmbedBuilder()
        .setTitle(`⭐ ${target.username} - Reytinq Kartı`)
        .setColor(0xffcc00)
        .setImage('attachment://reytinq.png')
        .setFooter({ text: 'ASTROL • Reytinq Sistemi' });

      await message.reply({ embeds: [embed], files: [attachment] });
    } catch (error) {
      console.error('Reytinq xətası:', error);
      message.reply('❌ Reytinq kartı yaradılarkən xəta baş verdi.');
    }
  }
};
