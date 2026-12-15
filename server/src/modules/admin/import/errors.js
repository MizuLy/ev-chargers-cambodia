// a problem with the uploaded file, shown to the admin as a 400
const badFile = ({ statusMessage }) => Object.assign(new Error(statusMessage), { status: 400 });

module.exports = { badFile };
