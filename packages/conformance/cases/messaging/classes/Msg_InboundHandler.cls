global class Msg_InboundHandler implements Messaging.InboundEmailHandler {
    global Messaging.InboundEmailResult handleInboundEmail(Messaging.InboundEmail email, Messaging.InboundEnvelope env) {
        Messaging.InboundEmailResult result = new Messaging.InboundEmailResult();
        System.debug('handler got ' + email.subject + ' from ' + email.fromAddress + ' envelope ' + env.fromAddress);
        result.message = 'handled ' + email.plainTextBody;
        return result;
    }
}
