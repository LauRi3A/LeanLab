# LeanGain Workout

เว็บแอป static สำหรับสร้างแผนออกกำลังกายเพิ่มกล้าม/เพิ่มน้ำหนัก โดยใช้ข้อมูลจาก `hasaneyldrm/exercises-dataset`

## Run

เปิดผ่าน local static server เพื่อให้ browser โหลดไฟล์และ request dataset ได้สม่ำเสมอ:

```powershell
cd outputs
python -m http.server 8787 --bind 127.0.0.1
```

แล้วเปิด:

```text
http://127.0.0.1:8787/index.html
```

## Structure

```text
outputs/
  index.html          โครงหน้าและ semantic markup
  assets/styles.css   layout, responsive rules, visual system
  assets/app.js       data loading, state, plan generation, filtering, local storage
```

## Engineering Notes

- ข้อมูลภายนอกผ่าน `normalizeExercises()` ก่อนเข้า state เพื่อกัน UI พังจาก record ที่ field ขาด
- repo ต้นทางไม่ bundle media แล้ว ดังนั้น `image`/`gif_url` ที่เป็น `null` จะถูกแทนด้วย placeholder จาก metadata
- preferences, favorite และ workout log เก็บใน `localStorage` ของ browser
- แอปไม่มี backend จึง deploy ได้กับ static host เช่น GitHub Pages, Firebase Hosting หรือ Netlify
- dataset และรูปโหลดจาก GitHub raw ถ้า offline หรือ GitHub rate limit หน้าเว็บจะแสดง error state

## Product Notes

- สูตรโปรตีนใช้ช่วงประมาณ `1.6-2.0 g/kg/day`
- calorie surplus ตั้งไว้เป็นแนวทางทั่วไป `+250` ถึง `+300`
- โหมด `คาลิสเทนิกส์` จำกัดแผนไปที่ `body weight` และใช้ progression ผ่านจำนวนครั้ง, tempo, มุมตัว และ variation
- แอปนี้ไม่แทนคำแนะนำทางการแพทย์ โดยเฉพาะกรณีเจ็บข้อ บาดเจ็บ หรือมีโรคประจำตัว
