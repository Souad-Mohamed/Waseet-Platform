import mongoose from "mongoose";

const checkConnection = async () => {
    await mongoose.connect(process.env.DB_URL as unknown as string)
        .then(() => {
            console.log(`sucess connect to DB ${process.env.DB_URL} 😎🔪🔪`)
        })
        .catch((error) => {
            console.log("fail connect to DB 🙄😒", error)
        })
}
export default checkConnection
