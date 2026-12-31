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
2. **Lobi.** Oyuncular TV'deki karekodu okutur ya da siteye girip kodu yazar; isim ve fotoğrafla katılır. Kurucu tartışma süresini (2, 3 veya 5 dakika) ve rol dağılımını burada ayarlar. Virüs takımı oyunu baştan ya da ilk ölümde bitirecek kadar kalabalıksa oyun başlatılamaz. Kurucu yanlış katılanı "Çıkar" ile siler, herkes gelince oyunu başlatır.
3. **Gece.** Herkes kimse bakmıyorken "Rolümü gör"e basar ve hamlesini gönderir. Özel gücü olmayanlar da "Geceyi onayla"ya basar; böylece kimin rolü olduğu anlaşılmaz. Gece bitene kadar hamle değiştirilebilir. Süre ilk gece 120, sonra 90 saniyedir.
4. **Sabah.** Ölenler rolleriyle, geri gelenler isimleriyle açıklanır. Analist sonucunu, DDoS saldırısına uğrayan da hamlesinin çalışmadığını "Rolüm ve gizli raporum"da görür.
5. **Tartışma.** Kalan süre TV'de ve telefonlarda görünür. Hayattaki herkes "Tartışmayı geç"e basarsa veya süre dolarsa oylama başlar.
6. **Oylama.** Herkes gizlice oy verir veya pas geçer. Eşitlikte ya da pas oyları en yüksek oya ulaştığında kimse atılmaz. Süre 60 saniyedir.
7. **Gün sonu.** Atılanın rolü açıklanır. Kazanan yoksa kurucu sonraki geceyi başlatır.
8. **Oyun sonu.** Roller ve puanlar açılır. Kurucu "Yeni oyun" derse aynı odada puanlar korunarak devam edilir. Kurucu odadan çıkarsa oda ve puanlar silinir; maç sonunu gören cihazlarda son sıralama ana ekrandaki "Son sıralama"da kalır.

Süre dolunca göndermeyenler atlanır. Kurucu paneli kimin beklendiğini gösterir; kurucu evreyi erken bitirebilir ya da ayrılan birini "Oyundan çıkar" ile eler. Maç sırasında Çıkış'a basan oyuncu da elenir ve rolü açılır; o maça dönemez, takımı kazansa da kazanma puanı almaz. Sayfayı yenileyen oyuncu ise ana ekrandaki "Odaya geri dön" ile rolünü kaybetmeden döner.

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

15 kişiden kalabalıkta iki ayrı oda daha dengeli olur.

## Yayına alırken

- **Firebase kuralları:** `firebase-kurallar.json` içeriği Firebase konsolunda Realtime Database > Rules sekmesine yapıştırılıp yayımlanır. Bu kurallar bütün odaların topluca okunmasını ve silinmesini engeller. Oda kodunu bilen biri o odayı yine değiştirebilir; bunu yalnızca Firebase girişi (Authentication) eklemek çözer.
- **Fotoğraflar:** Kurucu Çıkış'a basınca silinir. Sekme kapatıldıysa kurucunun aynı tarayıcısı, 12 saat sonra site ilk açıldığında siler.
- **Firebase adresi:** Ayar düğmesi yalnızca oda kurma ekranında görünür. Başka bir cihazda gerekirse adresin sonuna `?ayar` eklenir.
