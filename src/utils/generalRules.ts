// import mongoose from "mongoose"
// import z from "zod"



// export const generalRules={
//   id:z.string().refine((data)=>{
//     return mongoose.Types.ObjectId.isValid(data)
//   },{message:"invalid id"}),
//   email:z.string().email({message:"invalid email"}),
//   password:z.string().min(8,{message:"password must be at least 8 characters long"}), 
//   file:z.object({
//     filename:z.string().optional(),
//     originalname:z.string().optional(),
//     encoding:z.string().optional(),
//     mimetype:z.string().optional(),
//     buffer:z.any().optional(),
//     path:z.string().optional(),
//     size:z.number().optional(),

//   })
// }
