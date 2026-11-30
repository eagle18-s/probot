const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'qiymetlendir',
  aliases: ['reytinq-ver', 'rate'],
  async execute(message, args, client, ctx) {
    const target = message.mentions.users.first();
    if (!target) return message.reply('❌ İstifadəçi etiketləyin.\nMəsələn: `.qiymətləndir @Keto`');
    if (target.id === message.author.id) return message.reply('❌ Özünüzü qiymətləndirə bilməzsiniz.');
    if (target.bot) return message.reply('❌ Botları qiymətləndirə bilməzsiniz.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`rate_open_${target.id}`)
        .setLabel(`Qiymətləndir: ${target.username}`)
        .setStyle(ButtonStyle.Primary)
        .setEmoji('⭐')
    );

    await message.reply({
      content: `**${target.username}** istifadəçisini qiymətləndirmək üçün aşağıdakı düyməyə bas:`,
      components: [row]
    });
  }
};
