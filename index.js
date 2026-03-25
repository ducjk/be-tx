const puppeteer = require('puppeteer-core');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
// const TelegramBot = require('node-telegram-bot-api');

// Khởi tạo ứng dụng Express
const app = express();
const port = 3002

const Data = require('./model/data')

const prevData = {
    title: '0',
    number: '0'
}

let listNumber = []

// const token = '6552387368:AAGeVS3ziALp9-_G6jcZDv9eFlRxbTyZ664';
// const idGroup = -5066680060
// const idBot = '6552387368'

// const bot = new TelegramBot(token, {polling: true});

// Sử dụng middleware CORS
app.use(cors());


let db
const connectMongo = () => {
    mongoose.connect('mongodb://localhost:27017/taixiu');

    db = mongoose.connection;

    db.on('error', console.error.bind(console, 'Lỗi kết nối MongoDB:'));
    db.once('open', function () {
        console.log('Đã kết nối đến MongoDB');
    });
}

connectMongo()

const addData = async (input) => {
    try {
        const newData = new Data(input);
        await newData.save();
    } catch (err) {
        console.log('them that bai: ', err);
    }
}

const getData = async (page) => {
    try {

        let data = {
            title: '0',
            number: '0'
        }

        const dataNumber = await page.$$eval('._openNumber', elements => {
            dataNumber = elements.map(els => {
                return {
                    title: els.querySelector('h2').innerText,
                    number: els.querySelector('.number').innerText
                }
            })

            return dataNumber
        })

        data.title = dataNumber[0].title.slice(3, 15)
        data.number = dataNumber[0].number.replaceAll('\n', '')


        return data

    } catch (error) {
        console.log('error: ', error);
    }
}

const getDataNum = async (page) => {
    try {
        const dataNumber = await page.$$eval('.openNum', elements => {
            dataNumber = elements.map(els => {
                return {
                    els: els.innerText
                }
                //     console.log(els)
            })

            return dataNumber
        })


        dataNumber.shift()
        dataNumber.pop()
        dataNumber.pop()
        dataNumber.pop()


        let listNumber = []

        dataNumber.forEach(el => {
            let arr = el.els.split(',')
            arr.forEach(num => {
                // listNumber.push(num.slice(0, 2))
                // listNumber.push(num.slice(1, 3))
                // listNumber.push(num.slice(2, 4))
                // listNumber.push(num.slice(-2))

                for (let i = 0; i < num.length - 1; i++) {
                    listNumber.push(num.substring(i, i + 2));
                }
            })



        });


        const uniqueArr = [...new Set(listNumber)];

        return uniqueArr

    } catch (error) {
        console.log('error: ', error);
    }
}



(async () => {
    try {
        // 1. Kết nối vào Chrome đang mở
        const browser = await puppeteer.connect({
            browserURL: 'http://127.0.0.1:9222',
            defaultViewport: null,
        });

        console.log('✅ Đã attach vào Chrome thật');

        // 2. Lấy tất cả tab đang mở
        const pages = await browser.pages();

        // 3. Tìm tab đúng website (sửa domain cho đúng)
        const page = pages.find(p =>
            p.url().includes('https://ok8804.com/home/#/lottery?tabName=Lottery&id=47') // ← ĐỔI DOMAIN Ở ĐÂY
        );

        if (!page) {
            console.log('❌ Không tìm thấy tab website');
            return;
        }

        console.log('✅ Đã tìm thấy tab:', await page.title());

        // 4. Đợi trang ổn định
        // await page.waitForTimeout(2000);
        await new Promise(resolve => setTimeout(resolve, 2000));

        // ==============================
        // 5. BẮT ĐẦU CAN THIỆP TƯƠNG TÁC
        // ==============================


        setInterval(async () => {

            dataPresent = await getData(page)
            listNumber = await getDataNum(page)

            if (dataPresent) {
                if (dataPresent.title.length > 0 && dataPresent.number.length > 0) {
                    if (prevData.title != dataPresent.title) {
                        prevData.title = dataPresent.title
                        prevData.number = dataPresent.number
                        await addData({ ...dataPresent, listNumber })

                    }
                }
            }
        }, 3000)

        // Ví dụ 1: Click theo text (KHÔNG dùng class)
        // const btn = await page.$x("//*[contains(text(),'Xác nhận')]");
        // if (btn.length > 0) {
        //   await btn[0].click();
        //   console.log('✅ Đã click nút Xác nhận');
        // }

        // // Ví dụ 2: Điền input như người thật
        // await page.mouse.click(500, 400); // chỉnh tọa độ cho đúng
        // await page.keyboard.type('123456', { delay: 120 });

        // Ví dụ 3: Lắng nghe request backend
        // page.on('request', req => {
        //   if (req.url().includes('/api')) {
        //     console.log('🌐 API:', req.url());
        //   }
        // });

        // // Ví dụ 4: Chạy JS trực tiếp trên trang
        // await page.evaluate(() => {
        //   console.log('Bot đã can thiệp thành công');
        // });

        console.log('🎯 BOT ĐÃ CHẠY XONG');

    } catch (err) {
        console.error('❌ Lỗi:', err);
    }
})();

app.get('/api/data', async (req, res) => {
    try {
        const lastFiveRecords = await Data.find().sort({ _id: -1 }).limit(1); // Sắp xếp theo _id (theo thứ tự giảm dần) và giới hạn kết quả là 5 bản ghi cuối cùng
        res.json(lastFiveRecords);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/list-number', async (req, res) => {
    try {
        res.json(listNumber);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


app.get('/api/datas', async (req, res) => {
    try {
        const lastFiveRecords = await Data.find().sort({ _id: -1 }); // Sắp xếp theo _id (theo thứ tự giảm dần) và giới hạn kết quả là 5 bản ghi cuối cùng
        res.json(lastFiveRecords);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// app.get('/play', async (req, res) => {

//     try {
//         let title = req.query.title
//         bot.sendMessage(idGroup, `${title}`);
//         // const lastFiveRecords = await Data.find().sort({ _id: -1 }).limit(2000); // Sắp xếp theo _id (theo thứ tự giảm dần) và giới hạn kết quả là 5 bản ghi cuối cùng
//         res.json(`da call: ${title}`);
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// });

app.get('/api/data/by-date', async (req, res) => {
    try {
        const date = req.query.date; // 20260130

        if (!date || date.length !== 8) {
            return res.status(400).json({ message: 'date must be YYYYMMDD' });
        }

        const records = await Data.find({
            title: { $regex: `^${date}` }
        }).sort({ _id: -1 });

        res.json(records);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});



// Khởi động máy chủ
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});