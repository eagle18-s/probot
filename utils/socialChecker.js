const storage = require('./storage');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// RSS yoxlayıcısı
async function fetchRSS(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 ASTROL-Bot/1.0' }
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text;
  } catch (e) {
    console.error(`[RSS] ${url} xətası:`, e.message);
    return null;
  }
}

// XML-dən məlumat çıxaran sadə köməkçi
function parseXML(xml, tag) {
  const regex = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[(.*?)\\]\\]></${tag}>|<${tag}[^>]*>(.*?)</${tag}>`, 'g');
  const matches = [];
  let match;
  while ((match = regex.exec(xml)) !== null) {
    matches.push(match[1] || match[2] || '');
  }
  return matches;
}

async function checkSocials(client) {
  const socialData = storage.load('socials', {});
  if (!socialData || Object.keys(socialData).length === 0) return;

  const socialsCache = storage.load('socialsCache', {});

  for (const [guildId, data] of Object.entries(socialData)) {
    if (!data.channelId) continue;
    
    const guild = client.guilds.cache.get(guildId);
    if (!guild) continue;
    
    const channel = guild.channels.cache.get(data.channelId);
    if (!channel) continue;

    // 🔴 BURADA YOUTUBE, INSTAGRAM və X ÜÇÜN RSS LİNKLƏRİ OLACAQ
    // Sən öz hesablarının RSS linklərini bura əlavə edəcəksən
    const feeds = [
      {
        name: 'YouTube',
        url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCxxxxxxxxxxxxxxxx', // 🔴 Öz kanal ID-ni yaz
        color: 0xFF0000,
        emoji: '▶️',
        link: 'https://youtube.com/watch?v=',
        icon: 'https://cdn-icons-png.flaticon.com/512/1384/1384060.png'
      },
      {
        name: 'Instagram',
        url: 'https://rsshub.app/instagram/user/hesab_adiniz', // 🔴 RSSHub ilə işləyir
        color: 0xE1306C,
        emoji: '📸',
        link: 'https://instagram.com/p/',
        icon: 'https://cdn-icons-png.flaticon.com/512/174/174855.png'
      },
      {
        name: 'X (Twitter)',
        url: 'https://rsshub.app/twitter/user/hesab_adiniz', // 🔴 RSSHub ilə işləyir
        color: 0x000000,
        emoji: '✖️',
        link: 'https://x.com/hesab_adiniz/status/',
        icon: 'https://cdn-icons-png.flaticon.com/512/5969/5969020.png'
      }
    ];

    for (const feed of feeds) {
      try {
        const xml = await fetchRSS(feed.url);
        if (!xml) continue;

        // Ən son postun ID-sini tap
        const items = xml.split('<item>').slice(1);
        if (items.length === 0) continue;

        const latestItem = items[0];
        const titleMatch = latestItem.match(/<title>(.*?)<\/title>/);
        const linkMatch = latestItem.match(/<link>(.*?)<\/link>/);
        const pubDateMatch = latestItem.match(/<pubDate>(.*?)<\/pubDate>/);
        const descMatch = latestItem.match(/<description>(.*?)<\/description>/s);

        if (!titleMatch || !linkMatch) continue;

        const title = titleMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
        const link = linkMatch[1].trim();
        const pubDate = pubDateMatch ? new Date(pubDateMatch[1]) : new Date();
        const desc = descMatch ? descMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, '').trim().slice(0, 200) : '';

        const postId = link.split('/').pop() || link;
        const cacheKey = `${guildId}-${feed.name}`;

        // Əgər bu post artıq göndərilibsə, keç
        if (socialsCache[cacheKey] === postId) continue;

        // Yeni post! Bildiriş göndər
        const embed = new EmbedBuilder()
          .setAuthor({ name: `Yeni ${feed.name} Paylaşımı!`, iconURL: feed.icon })
          .setTitle(title.slice(0, 256))
          .setURL(link)
          .setDescription(desc ? `> ${desc}` : '*Mətn yoxdur*')
          .setColor(feed.color)
          .setFooter({ text: `ASTROL • ${feed.name} Bildirişi`, iconURL: client.user.displayAvatarURL() })
          .setTimestamp(pubDate);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel('Paylaşımı Aç')
            .setURL(link)
            .setStyle(ButtonStyle.Link)
            .setEmoji(feed.emoji)
        );

        await channel.send({ 
          content: `🔔 **Yeni paylaşım!** @everyone`, 
          embeds: [embed], 
          components: [row] 
        }).catch(() => {});

        // Yaddaşa yaz
        socialsCache[cacheKey] = postId;
        storage.save('socialsCache', socialsCache);

      } catch (e) {
        console.error(`[SocialCheck] ${feed.name} xətası:`, e.message);
      }
    }
  }
}

module.exports = { checkSocials };
