const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const storage = require('../utils/storage');

module.exports = {
  name: 'reac',
  aliases: ['reactionrole', 'rr', 'reaksiya'],
  async execute(message, args, client, ctx) {
    // 1. Yalnız Adminlər istifadə edə bilər
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ Bu əmri yalnız Administratorlar istifadə edə bilər.');
    }

    // 2. Arqumentləri yoxla
    // Format: .reac <Mesaj ID> <Emoji1> <@Rol1> <Emoji2> <@Rol2> ...
    const msgId = args[0];
    const pairs = args.slice(1);

    if (!msgId || !/^\d{17,20}$/.test(msgId)) {
      return message.reply('❌ Zəhmət olmasa düzgün Mesaj ID-si yaz.\nMəsələn: `.reac 123456789012345678 🎮 @Oyunçu 🎨 @Dizayner`');
    }

    if (pairs.length === 0 || pairs.length % 2 !== 0) {
      return message.reply('❌ Format səhvdir. Hər emoji üçün bir rol yazmalısan.\nMəsələn: `.reac <mesajID> 🎮 @Rol1 🎨 @Rol2`');
    }

    // 3. Mesajı tap
    const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
    if (!targetMsg) {
      return message.reply('❌ Mesaj tapılmadı. (Mesajın eyni kanalda olduğuna əmin ol).');
    }

    // 4. Emoji-Rol cütlüklərini parse et
    const newPairs = [];
    for (let i = 0; i < pairs.length; i += 2) {
      const emoji = pairs[i];
      const roleMention = pairs[i + 1];
      
      // Rol ID-sini çıxar (<@&123456789012345678> formatından)
      const roleIdMatch = roleMention.match(/^<@&(\d+)>$/);
      if (!roleIdMatch) {
        return message.reply(`❌ **${roleMention}** düzgün rol deyil. Zəhmət olmasa rolu etiketlə (@Rol).`);
      }
      const roleId = roleIdMatch[1];
      
      const role = message.guild.roles.cache.get(roleId);
      if (!role) {
        return message.reply(`❌ **${roleMention}** rolunu tapa bilmədim.`);
      }

      newPairs.push({ emoji, roleId: role.id, roleName: role.name });
    }

    // 5. Yaddaşdan mövcud setup-u yüklə
    const rrData = storage.load('reactionRoles', {});
    if (!rrData[message.guild.id]) rrData[message.guild.id] = {};
    if (!rrData[message.guild.id][msgId]) rrData[message.guild.id][msgId] = { buttons: [] };

    const existing = rrData[message.guild.id][msgId].buttons;

    // 6. Yeni cütlükləri əlavə et (və ya yenilə)
    let addedCount = 0;
    let updatedCount = 0;

    for (const pair of newPairs) {
      const idx = existing.findIndex(b => b.emoji === pair.emoji);
      if (idx !== -1) {
        // Mövcud emoji-ni yenilə
        existing[idx].roleId = pair.roleId;
        existing[idx].roleName = pair.roleName;
        updatedCount++;
      } else {
        // Yeni emoji əlavə et
        existing.push({ emoji: pair.emoji, roleId: pair.roleId, roleName: pair.roleName });
        addedCount++;
      }
    }

    // Limit yoxlaması (maksimum 20 reaksiya)
    if (existing.length > 20) {
      return message.reply('❌ Bir mesaja maksimum **20** fərqli emoji əlavə edilə bilər.');
    }

    storage.save('reactionRoles', rrData);

    // 7. Mesaja reaksiyaları əlavə et
    let reactFailCount = 0;
    for (const pair of newPairs) {
      try {
        await targetMsg.react(pair.emoji);
      } catch (e) {
        reactFailCount++;
        console.error(`Reaksiya əlavə edilə bilmədi (${pair.emoji}):`, e.message);
      }
    }

    // 8. Nəticə haqqında məlumat ver
    let resultMsg = `✅ **Uğurla tamamlandı!**\n\n`;
    if (addedCount > 0) resultMsg += `➕ **${addedCount}** yeni rol əlavə edildi.\n`;
    if (updatedCount > 0) resultMsg += `🔄 **${updatedCount}** mövcud rol yeniləndi.\n`;
    if (reactFailCount > 0) resultMsg += `⚠️ **${reactFailCount}** emoji əlavə edilə bilmədi (botun yetkisi çatmır ola bilər).\n`;
    
    resultMsg += `\n📊 **Cəmi:** Bu mesajda artıq **${existing.length}** reaksiya-rol var.\n`;
    resultMsg += `\n🔗 **Mesaj:** [Bura bas](${targetMsg.url})\n\n`;
    resultMsg += `**Mövcud Rollar:**\n`;
    resultMsg += existing.map(p => `> ${p.emoji} → **${p.roleName}**`).join('\n');

    message.reply(resultMsg);
  }
};
