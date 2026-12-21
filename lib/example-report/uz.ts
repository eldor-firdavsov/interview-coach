import type { Example } from '.'

export const uz: Example = {
  jobTitle: 'Frontend dasturchi',
  company: 'Larkfield Maps',
  report: {
    overallScore: 6,
    verdict: 'Texnik fikrlashingiz kuchli, lekin hikoyalaringiz natijaga yetmay toʻxtab qoladi.',
    strengths: [
      'Biror narsani oʻzgartirishdan oldin sekinlashuvni oʻlchashingizni va qaysi vositani ishlatishingizni aytdingiz.',
      'Qulaylikni haqiqiy odam, yaʼni sichqonchaga umuman tegmaydigan dispetcher misolida tushuntirdingiz.',
      'Bir marta taxmin qilib vaqt yoʻqotganingizni tan oldingiz va endi nimani boshqacha qilishingizni aytdingiz.',
    ],
    weakSpots: [
      'Kelishmovchilik haqidagi hikoyada nima qaror qilingani va qanday tugagani aytilmagan.',
      '«Ancha tezlashdi» degan gap ortida raqam yoʻq, shuning uchun natijani baholab boʻlmaydi.',
      'Bu ishni xohlash sababingiz deyarli har qanday mahsulot kompaniyasiga toʻgʻri keladi.',
    ],
    strongerAnswer:
      'Oldingi jamoamda hamkasbim jadval komponentini qaytadan yozmoqchi edi, men esa borini tuzatmoqchi edim. Tanlashdan oldin bir kun oʻlchashga ajratishni taklif qildim. Men sahifa ishlashini tahlil qildim, u esa yangi jadvalning xomaki variantini tayyorladi. Raqamlar kechikishning koʻp qismi bitta keraksiz qayta chizishdan ekanini koʻrsatdi. Avval shuni tuzatdik va qayta yozishga [muddat] oʻtgach qaytishga kelishdik. Yuklanish vaqti [avvalgi] dan [keyingi] ga tushdi. Xulosam shuki, ikkalamiz ham taxmin bilan bahslashgan ekanmiz, bir haftalik muhokama hal qilmagan narsani bir kunlik oʻlchov hal qildi.',
    practiceNext: [
      'Ikkita hikoyangizni olib, har biriga bittadan raqam qoʻshing: tejalgan vaqt, foydalanuvchilar soni yoki tuzatilgan xatolar.',
      'Kelishmovchilik hikoyasini 90 soniyada aytib, ovozingizni yozib oling va uni qabul qilingan qaror bilan tugating.',
      'Vakansiyadagi tafsilotlardan foydalanib, yoʻnalishlarni rejalashtirish sizga nega qiziqligi haqida uchta gap yozing.',
    ],
  },
  questions: [
    {
      id: 'example-1', position: 1, type: 'behavioral',
      text: 'Biror narsani qanday qilish haqida hamkasbingiz bilan kelisha olmagan holatni aytib bering. Nima boʻldi?',
      answer: {
        text: 'Hamkasbim jadval komponentimizni noldan qayta yozmoqchi edi, men esa borini tuzatish kerak deb oʻylardim. Kod tekshiruvlarida buni koʻp muhokama qildik. Qayta yozish xavfli ekanini tushuntirdim, oxirida kelishib oldik va munosabatimiz yaxshi qoldi.',
        score: 4, tip: '«Kelishib oldik» nimani anglatishini ayting: qaysi variantni tanladingiz, kim qaror qildi va keyin nima boʻldi.',
      },
    },
    {
      id: 'example-2', position: 2, type: 'behavioral',
      text: 'Mijoz siz yaratgan narsadan foydalanayotganini kuzatib, nimani oʻrganganingizni aytib bering.',
      answer: {
        text: 'Sichqonchaga umuman tegmaydigan dispetcher yonida oʻtirdim. Sana tanlash oynamiz fokusni qoʻyib yubormas ekan, shuning uchun u sanalarni eslatmalar ilovasida yozib, keyin koʻchirib qoʻyardi. Men uni klaviatura bilan toʻliq ishlaydigan qilib qayta yozdim va unga bu aylanma yoʻl kerak boʻlmay qoldi.',
        score: 8, tip: 'Kuchli hikoya. Tuzatish koʻlamini koʻrsatish uchun yana necha kishida shu muammo borligini qoʻshing.',
      },
    },
    {
      id: 'example-3', position: 3, type: 'technical',
      text: 'Xaritamiz minglab harakatdagi avtobuslarni koʻrsatadi va surilganda qotib qoladi. Sababini qanday topasiz?',
      answer: {
        text: 'Avval Performance panelida surishni yozib olib, vaqt skriptlarga, joylashtirishga yoki chizishga ketayotganini koʻrardim. Agar React har bir belgini qayta chizayotgan boʻlsa, koordinatalarni holatdan chiqarib, canvasda chizardim. Bir marta taxmin bilan hammasini memoizatsiya qilganman, hech narsa oʻzgarmagan, shuning uchun endi avval oʻlchayman. Natijada ancha tezlashdi.',
        score: 8, tip: '«Ancha tezlashdi» oʻrniga kadr vaqtining avvalgi va keyingi qiymatini ayting.',
      },
    },
    {
      id: 'example-4', position: 4, type: 'technical',
      text: 'Kichik jamoa haqiqatan rioya qila oladigan tezlik chegaralarini qanday belgilaysiz?',
      answer: {
        text: 'Ilova hajmi va bosishga javob vaqti kabi bir-ikkita koʻrsatkich tanlab, ularni CIda tekshirardim va chegaradan oshsa, yigʻishni toʻxtatardim. Raqamlarni jamoa birga kelishib olishi kerak.',
        score: 6, tip: 'Boshlangʻich raqamlarni qanday tanlashingizni va kerakli funksiya chegaraga sigʻmasa, nima qilishingizni tushuntiring.',
      },
    },
    {
      id: 'example-5', position: 5, type: 'role_fit',
      text: 'Nega aynan avtobus yoʻnalishlarini rejalashtiruvchilar uchun dastur yaratmoqchisiz?',
      answer: {
        text: 'Haqiqiy foydalanuvchilari va qiyin texnik masalalari bor mahsulotlar menga yoqadi, kichik jamoada esa katta taʼsir koʻrsata olaman.',
        score: 4, tip: 'Faqat shu ishda bor narsani ayting, masalan, oyiga ikki marta dispetcherlar bilan qoʻngʻiroqlar.',
      },
    },
  ],
}
