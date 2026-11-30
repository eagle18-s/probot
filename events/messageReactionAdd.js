const storage = require('../utils/storage');

module.exports = {
  name: 'messageReactionAdd',
  async execute(reaction, user, client) {
    // Botların reaksiyalarını ignore et
    if (user.bot) return;

    // Partial reaksiyaları tam yüklə
    if (reaction.partial) {
      try { await reaction.fetch(); } catch { return; }
    }

    const guildId = reaction.message.guild?.id;
    if (!guildId) return;

    // Yaddaşdan bu mesaj üçün setup-u yoxla
    const rrData = storage.load('reactionRoles', {});
    const panels = rrData[guildId] || {};
    const panel = panels[reaction.message.id];

    // Əgər bu mesaj setup edilməyibsə, heç nə etmə
    if (!panel || !panel.buttons || panel.buttons.length === 0) return;

    // Reaksiya edilən emojini tap
    const emoji = reaction.emoji.name || reaction.emoji.id;
    
    // Bu emoji üçün rol təyin edilibmi?
    const roleData = panel.buttons.find(b => 
      b.emoji === emoji || 
      b.emoji === reaction.emoji.toString() ||
      b.emoji === `<:${reaction.emoji.name}:${reaction.emoji.id}>`
    );
    
    if (!roleData) return; // Əgər bu emoji üçün rol yoxdursa, heç nə etmə

    // İstifadəçini tap
    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    // Rolu tap
    const role = reaction.message.guild.roles.cache.get(roleData.roleId);
    if (!role) return;

    // İstifadəçidə artıq bu rol varsa, təkrar vermə
    if (member.roles.cache.has(role.id)) return;

    // Rolu ver
    await member.roles.add(role, `Reaksiya rolu: ${emoji}`).catch(err => {
      console.error(`[reactionAdd] Rol verilə bilmədi:`, err.message);
    });
  }
};
