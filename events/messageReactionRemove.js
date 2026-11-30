const storage = require('../utils/storage');

module.exports = {
  name: 'messageReactionRemove',
  async execute(reaction, user, client) {
    if (user.bot) return;

    if (reaction.partial) {
      try { await reaction.fetch(); } catch { return; }
    }

    const guildId = reaction.message.guild?.id;
    if (!guildId) return;

    const rrData = storage.load('reactionRoles', {});
    const panels = rrData[guildId] || {};
    const panel = panels[reaction.message.id];

    if (!panel || !panel.buttons || panel.buttons.length === 0) return;

    const emoji = reaction.emoji.name || reaction.emoji.id;
    const roleData = panel.buttons.find(b => 
      b.emoji === emoji || 
      b.emoji === reaction.emoji.toString() ||
      b.emoji === `<:${reaction.emoji.name}:${reaction.emoji.id}>`
    );
    
    if (!roleData) return;

    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    const role = reaction.message.guild.roles.cache.get(roleData.roleId);
    if (!role) return;

    // Rolu geri al
    await member.roles.remove(role, `Reaksiya rolu geri alındı: ${emoji}`).catch(err => {
      console.error(`[reactionRemove] Rol alına bilmədi:`, err.message);
    });
  }
};
