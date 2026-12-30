// Fallback if the share arrives before the app's offline helper is ready: just open the app.
module.exports=(req,res)=>{res.statusCode=303;res.setHeader('Location','/?shared=0');res.end()};
