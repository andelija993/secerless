import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';
import prisma from './src/lib/prisma.js';

cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
const dir = '/Users/anesic/Downloads/instagram-secerless-2026-12-08-jo0CqATu/media/posts/';
const admin = await prisma.user.findUnique({ where: { email: process.env.ADMIN_EMAIL || 'admin@secerless.dev' } });
if (!admin) throw new Error('admin not found');
const orderSr = '🛒 Poruči direktno na sajtu, plaćanje pouzećem. 📦 Dostava širom Srbije.';
const orderEn = '🛒 Order directly on the site, pay on delivery. 📦 Delivery across Serbia.';

const posts = [
  { slug: 'meet-what-a-date', date: '2026-12-01', img: '18452341567132508',
    title: 'Meet What a Date!', titleSr: 'Upoznajte What a Date!',
    content: `Carefully chosen dates, creamy fillings and quality Belgian chocolate, combined into handmade pralines.\n\nBorn from the wish to give holiday gifts a slightly different taste.\n\nFor the ones you love. For special moments. Or simply for yourself.\n\nFour irresistible flavours, three sizes of gift boxes and countless reasons to give.\n\nWhich one is your perfect Date? ✨\n\n${orderEn}`,
    contentSr: `Pažljivo birane urme, kremasta punjenja i kvalitetna belgijska čokolada, spojeni u ručno rađene praline.\n\nNastale iz želje da prazničnim poklonima damo malo drugačiji ukus.\n\nZa one koje volite. Za posebne trenutke. Ili jednostavno za sebe.\n\nČetiri neodoljiva ukusa, tri veličine poklon-pakovanja i bezbroj razloga za darivanje.\n\nKoji je vaš savršen Date? ✨\n\n${orderSr}` },
  { slug: 'hazelnut-praline', date: '2026-12-02', img: '17876098881646761',
    title: 'Hazelnut Praline', titleSr: 'Hazelnut Praline',
    content: `Judging by your votes in the poll, this flavour is your favourite, so I decided to introduce it first.\n\nA naturally sweet date filled with 100% hazelnut butter, coated in real Belgian dark chocolate and sprinkled with roasted hazelnut pieces.\n\nCreamy inside, crunchy outside. A rich taste with just four carefully chosen ingredients.\n\nFor all lovers of hazelnut and dark chocolate. 🤎\n\n${orderEn}`,
    contentSr: `Sudeći po vašim glasovima u anketi, ovaj ukus je vaš favorit, pa sam odlučila da vam njega prvo predstavim.\n\nPrirodno slatka urma, punjena 100% puterom od lešnika, obavijena pravom belgijskom crnom čokoladom i posuta komadićima pečenog lešnika.\n\nKremasta iznutra, hrskava spolja. Bogat ukus i samo četiri pažljivo birana sastojka.\n\nZa sve ljubitelje kombinacije lešnika i crne čokolade. 🤎\n\n${orderSr}` },
  { slug: 'berry-cashew', date: '2026-12-03', img: '18124487855014082',
    title: 'Berry Cashew', titleSr: 'Berry Cashew',
    content: `Another one of your favourites!\n\nA naturally sweet date filled with 100% cashew butter, wrapped in real Belgian white chocolate and topped with freeze-dried berries.\n\nDelicate, creamy, with a slightly tangy fruity note. 🤍\n\n${orderEn}`,
    contentSr: `Još jedan od vaših favorita!\n\nPrirodno slatka urma, punjena 100% puterom od indijskog oraha, obavijena pravom belgijskom belom čokoladom i upotpunjena liofilizovanim bobičastim voćem.\n\nNežna, kremasta, sa blago kiselkastom voćnom notom. 🤍\n\n${orderSr}` },
  { slug: 'peanut-delight', date: '2026-12-04', img: '18158729278463142',
    title: 'Peanut Delight', titleSr: 'Peanut Delight',
    content: `For all lovers of the irresistible combination of peanuts and milk chocolate!\n\nA naturally sweet date filled with 100% peanut butter and coated in real Belgian milk chocolate.\n\nCreamy inside, crunchy outside. A simple combination that is hard to resist. 🥜\n\n${orderEn}`,
    contentSr: `Za sve ljubitelje neodoljive kombinacije kikirikija i mlečne čokolade!\n\nPrirodno slatka urma, punjena 100% puterom od kikirikija i prelivena pravom belgijskom mlečnom čokoladom.\n\nKremasta iznutra, hrskava spolja. Jednostavna kombinacija kojoj je teško odoleti. 🥜\n\n${orderSr}` },
  { slug: 'winter-magic', date: '2026-12-05', img: '18082084820404522',
    title: 'Winter Magic (limited edition)', titleSr: 'Winter Magic (limitirana serija)',
    content: `A flavour that brings true holiday magic to every bite.\n\nA naturally sweet date filled with creamy Speculoos spread, coated in real Belgian milk chocolate and sprinkled with Speculoos biscuit pieces.\n\nThe scent of winter spices, caramelised biscuit and rich chocolate. Everything we love about the holidays, in one praline. 🤎\n\nYour perfect winter Date!\n\n${orderEn}`,
    contentSr: `Ukus koji donosi pravu prazničnu čaroliju u svakom zalogaju.\n\nPrirodno slatka urma, punjena kremastim Speculoos namazom, prelivena pravom belgijskom mlečnom čokoladom i posuta komadićima Speculoos keksa.\n\nMiris zimskih začina, karamelizovanog keksa i bogate čokolade. Sve što volimo kod praznika, u jednoj pralini. 🤎\n\nVaš savršen zimski Date!\n\n${orderSr}` },
  { slug: 'holiday-gift-boxes', date: '2026-12-06', img: '18141964324631757',
    title: 'Give something different this holiday season', titleSr: 'Ove praznike poklonite nešto drugačije',
    content: `Holiday gift boxes from just 330 dinars!\n\nWhat a Date! by Šećerless: handmade pralines from naturally sweet dates, creamy fillings and real Belgian chocolate.\n\n🎁 Every box comes with a New Year's charm as a gift.\n\nNote: the Belgian chocolate we use contains sugar. With advance notice, pralines with dark chocolate of at least 70% cocoa are possible.\n\nMake it a sweet DATE! ❤️\n\n${orderEn}`,
    contentSr: `Praznična pakovanja već od 330 dinara!\n\nWhat a Date! by Šećerless: ručno rađene praline od prirodno slatkih urmi, kremastih punjenja i prave belgijske čokolade.\n\n🎁 Uz svako pakovanje dobijate novogodišnji privezak na poklon.\n\nNapomena: belgijska čokolada koju koristimo sadrži šećer. Uz prethodnu najavu moguća je izrada pralina sa crnom čokoladom sa najmanje 70% kakaa.\n\nMake it a sweet DATE! ❤️\n\n${orderSr}` },
];

for (const p of posts) {
  const r = await cloudinary.uploader.upload(`${dir}${p.img}.jpg`, { folder: 'secerless/shop', public_id: `wad-post-${p.img}`, overwrite: false });
  const data = { title: p.title, titleSr: p.titleSr, content: p.content, contentSr: p.contentSr, coverImageUrl: r.secure_url, section: 'what-a-date', published: true, publishedAt: new Date(`${p.date}T12:00:00Z`) };
  await prisma.blogPost.upsert({ where: { slug: p.slug }, update: data, create: { ...data, slug: p.slug, authorId: admin.id } });
  console.log('ok', p.slug);
}
process.exit(0);
