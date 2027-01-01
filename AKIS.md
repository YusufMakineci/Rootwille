# Rootville oyun akışı

```mermaid
flowchart TD
  A[Kurucu oda açar] --> B[Oyuncular kodla katılır]
  B --> C[Lobi: roller kişi sayısına göre belirlenir]
  C --> D[Gece: herkes rolünü açar ve hamlesini gönderir]
  D --> E{Kazanan var mı?}
  E -- Hayır --> F[Sabah raporu ve süreli tartışma]
  F -- Süre doldu veya herkes geçti --> G[Gizli oylama]
  G --> H{Kazanan var mı?}
  H -- Hayır --> I[Gün sonu]
  I --> D
  E -- Evet --> J[Oyun sonu: bütün roller açılır]
  H -- Evet --> J
  J --> C
```

## Bir maç nasıl oynanır?

1. **Hazırlık.** Kurucu "Oda kur"a basar. Ödüllü oyunda "Sadece yönetiyorum"u seçer ve prize takılı bir bilgisayar kullanır; turları bu cihaz ilerletir. Büyük ekranda "Tahta" açılıp aynı kod girilir.
2. **Lobi.** Oyuncular TV'deki karekodu okutur ya da siteye girip kodu yazar; isim ve fotoğrafla katılır. Kurucu gece, tartışma ve oylama sürelerini ve rol dağılımını burada ayarlar. Fotoğrafı olmayan herkese odada başka kimsede olmayan bir avatar verilir. Virüs takımı oyunu baştan ya da ilk ölümde bitirecek kadar kalabalıksa oyun başlatılamaz. Kurucu yanlış katılanı "Çıkar" ile siler, herkes gelince oyunu başlatır.
3. **Gece.** İlk gecenin başında TV'de hangi rolden kaç kişi olduğu görünür. Herkes kimse bakmıyorken "Rolümü gör"e basar ve hamlesini gönderir. O gece hamlesi olmayanlar en çok şüphelendikleri kişiyi seçer; bu seçim oyunu etkilemez, yalnızca ekranların aynı görünmesini sağlar. Rol ekranı herkeste aynı renk ve düzendedir. Gece bitene kadar seçim değiştirilebilir. Süre varsayılan olarak 90 saniyedir, ilk gece 30 saniye fazladır.
4. **Sabah.** Ölenlerin yalnızca virüs takımından (Virüs ya da DDoS) olup olmadığı, geri gelenlerin ismi açıklanır. Tam roller maç sonunda açılır. Analist sonucunu, DDoS saldırısına uğrayan da hamlesinin çalışmadığını "Rolüm ve gizli raporum"da görür.
5. **Tartışma.** Kalan süre TV'de ve telefonlarda görünür. Hayattaki herkes "Tartışmayı geç"e basarsa veya süre dolarsa oylama başlar.
6. **Oylama.** Herkes oy verir veya pas geçer; oy göndermeyen pas geçmiş sayılır. Birinin atılması için hayattakilerin en az yarısının oyu gerekir (15 kişide 8). Eşitlikte kimse atılmaz. Süre varsayılan olarak 60 saniyedir.
7. **Gün sonu.** Atılanın virüs takımından olup olmadığı ve kimin kime oy verdiği açıklanır. Kazanan yoksa kurucu sonraki geceyi başlatır.
8. **Oyun sonu.** TV'de kazananlar, kimin hangi rolde olduğu ve genel sıralama sırayla görünür; telefonda roller puanların yanında yazar. Kurucu "Yeni oyun" derse aynı odada puanlar korunarak devam edilir. Kurucu odadan çıkarsa oda ve puanlar silinir; maç sonunu gören cihazlarda son sıralama ana ekrandaki "Son sıralama"da kalır.

Kurucu paneli kimin beklendiğini ve kimin çıkış yaptığını gösterir. Kurucu süren evreyi 30 saniye uzatıp kısaltabilir, evreyi erken bitirebilir (tartışmayı atlama dahil), maçı puan yazmadan iptal edebilir ya da birini "Oyundan çıkar" ile eler. Kurucunun çıkardığı oyuncunun da yalnızca virüs takımından olup olmadığı görünür, o maça dönemez ve takımı kazansa da kazanma puanı almaz.

Elenen oyuncuya maç bitene kadar Çıkış düğmesi gösterilmez, çünkü sonraki maçta yeniden oynar. Yaşayan oyuncu Çıkış'a basarsa elenmez: yeri ve rolü durur, dönene kadar beklenmez ama oylamada hayatta sayılır. Çıkan, sayfayı yenileyen ya da sekmesi kapanan oyuncu ana ekrandaki "Odaya geri dön" ile kaldığı yerden devam eder. Sekmesini kapatan kişi kurucuda "çıkış yaptı" diye görünmez, "Beklenen" listesinde kalır. Çıkış yapan biri dönmeden ya da listeden çıkarılmadan yeni maç başlatılamaz.

## Roller

| Rol | Takım | Ne yapar? |
|---|---|---|
| Virüs | Virüs | Ekipçe bir kişi seçerler, en çok seçilen gece ölür |
| DDoS Saldırganı | Virüs | Seçtiği kişinin o geceki hamlesi çalışmaz; tek kullanımlık hakkı harcanmaz. Aynı kişiyi üst üste seçemez. Son virüs elenirse onun yerine geçer |
| Antivirüs | Köy | Birini gece saldırılarından korur. Aynı kişiyi üst üste koruyamaz |
| Analist | Köy | Her gece birini tarar, sonucu sabah görür |
| Gri Şapka | Köy | Oyun boyunca bir kez ateş eder |
| Yedekleme | Köy | Oyun boyunca bir kez, ölen birini geri getirir; elenen bir virüs de geri gelebilir |
| Truva Atı | Köy | Analist onu virüs görür |
| Köylü | Köy | Özel gücü yok; tartışır ve oy verir |
| Soytarı | Tek başına | Oylamada atılırsa kazanır; gece ölürse kazanamaz |

Gece hamleleri aynı anda olur: o gece ölen birinin hamlesi de geçerlidir. Analist taradığı gece ölürse sonucu göremez. Virüslerin oyları eşitse hedeflerden biri rastgele seçilir.

## Kim kazanır?

- **Köylüler:** virüs takımından kimse kalmazsa
- **Virüs takımı:** hayattakilerin en az yarısını oluşturursa
- **Soytarı:** oylamada atılırsa; oyun hemen biter

Takımı kazanan oyuncu ölmüş olsa da kazanır.

## Puanlar

Maç bitince telefonlarda kimin neden kaç puan aldığı, TV'de kazananlar ve herkesin yer aldığı genel sıralama görünür. Puanlar oda açık kaldıkça maçtan maça birikir.

| Neden | Puan |
|---|---|
| Köylüler kazanır (takımdaki herkes) | 2 |
| Virüs takımı kazanır (takımdaki herkes) | 6 |
| Soytarı kazanır | 10 |
| Virüs takımından birine oy vermek | 1 |
| Analist: virüs takımından birini bulmak (kişi başına bir kez) | 1 |
| Yedekleme: köyden birini geri getirmek | 1 |
| Gri Şapka: virüs takımından birini vurmak | 2 |
| Antivirüs: köyden başka birini kurtarmak | 2 |

Bireysel puanları yalnızca köy takımı toplar. Eşit puanda daha çok maç kazanan öndedir.

## Otomatik rol dağılımı

| Kişi | Virüs | DDoS | Antivirüs | Analist | Gri Şapka | Yedekleme | Truva Atı | Soytarı | Köylü |
|---|---|---|---|---|---|---|---|---|---|
| 10 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| 11 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 2 |
| 12 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 3 |
| 13 | 3 | 1 | 1 | 1 | 2 | 1 | 1 | 1 | 2 |
| 14 | 3 | 1 | 1 | 1 | 2 | 1 | 1 | 1 | 3 |
| 15 | 3 | 1 | 1 | 1 | 2 | 1 | 2 | 1 | 3 |
| 16 | 3 | 1 | 1 | 1 | 2 | 1 | 2 | 1 | 4 |

16 kişiden kalabalıkta iki ayrı oda daha dengeli olur.

## Yayına alırken

- **Firebase kuralları:** `firebase-kurallar.json` içeriği Firebase konsolunda Realtime Database > Rules sekmesine yapıştırılıp yayımlanır. Bu kurallar bütün odaların topluca okunmasını ve silinmesini engeller. Oda kodunu bilen biri o odayı yine değiştirebilir; bunu yalnızca Firebase girişi (Authentication) eklemek çözer.
- **Fotoğraflar:** Kurucu Çıkış'a basınca silinir. Sekme kapatıldıysa kurucunun aynı tarayıcısı, 12 saat sonra site ilk açıldığında siler.
- **Firebase adresi:** Ayar düğmesi yalnızca oda kurma ekranında görünür. Başka bir cihazda gerekirse adresin sonuna `?ayar` eklenir.
