const object_ = (
    status,
    res,
    message = '',
    data = {}
) => {
    return { 
        status,
        res,
        data,
        message
    }
}

global.object_ = object_; // Hacer la función global para que pueda ser utilizada en cualquier parte del proyecto

export default object_;