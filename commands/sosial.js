const { PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const storage = require('../utils/storage');
const { checkSocials } = require('../utils/socialChecker');

module.exports = {
  name: 'sosial',
  aliases: ['social', 'sosial-setup'],
  async execute(message, args, client, ctx) {
    // 1. Yoxlama
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply('❌ Bu əmri yalnız "Serveri İdarə Et" yetkisi olanlar istifadə edə bilər.');
    }

    const channel = message.mentions.channels.first();
    if (!channel) {
      return message.reply('❌ İstifadə qaydası: `.sosial #kanal`\nMəsələn: `.sosial #sosial-media`');
    }

    // 2. Gözəl bir Embed hazırlayırıq (Panel)
    const embed = new EmbedBuilder()
      .setAuthor({ 
        name: 'ASTROL • Sosial Media Mərkəzi', 
        iconURL: client.user.displayAvatarURL() 
      })
      .setTitle('🌐 **Sosial Şəbəkələrimizi İzləyin!**')
      .setDescription(
        'Aşağıdakı düymələrə basaraq bizim rəsmi sosial media hesablarımızı izləyə bilərsiniz.\n\n' +
        '**🔔 Bildiriş Sistemi:**\n' +
        '> Yeni video, story və ya paylaşım olduqda bot **avtomatik olaraq** bu kanala bildiriş göndərəcək.'
      )
      .setColor(0x5865F2)
      .setImage('https://i.imgur.com/your_banner_here.png') // İstəsən bura öz bannerini qoy
      .setFooter({ text: 'ASTROL • Sosial Media', iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    // 3. Sosial Şəbəkə Düymələri
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('YouTube')
        .setURL('https://youtube.com/@kanal_adiniz') // 🔴 Öz linkinlə əvəz et
        .setStyle(ButtonStyle.Link)
        .setEmoji('▶️'),
      new ButtonBuilder()
        .setLabel('Instagram')
        .setURL('https://instagram.com/hesab_adiniz') // 🔴 Öz linkinlə əvəz et
        .setStyle(ButtonStyle.Link)
        .setEmoji('📸'),
      new ButtonBuilder()
        .setLabel('X (Twitter)')
        .setURL('https://x.com/hesab_adiniz') // 🔴 Öz linkinlə əvəz et
        .setStyle(ButtonStyle.Link)
        .setEmoji('✖️'),
      new ButtonBuilder()
        .setLabel('TikTok')
        .setURL('https://tiktok.com/@hesab_adiniz') // 🔴 Öz linkinlə əvəz et
        .setStyle(ButtonStyle.Link)
        .setEmoji('🎵')
    );

    // 4. Kanalı yadda saxla
    const socialData = storage.load('socials', {});
    if (!socialData[message.guild.id]) socialData[message.guild.id] = {};
    socialData[message.guild.id].channelId = channel.id;
    storage.save('socials', socialData);

    // 5. Mesajı göndər
    await channel.send({ embeds: [embed], components: [row] });
    await message.reply(`✅ Sosial media paneli ${channel} kanalına göndərildi!\n\n**Qeyd:** Bildirişlərin gəlməsi üçün botun arxa planda sosial şəbəkələri yoxlaması lazımdır.`);

    // Arxa plan yoxlamasını başlat (əgər hələ başlamayıbsa)
    if (!client.socialInterval) {
      client.socialInterval = setInterval(() => {
        checkSocials(client);
      }, 5 * 60 * 1000); // Hər 5 dəqiqədə bir yoxla
    }
  }
};
