@RestResource(urlMapping='/RestWidgets/*')
global with sharing class Rest_Widgets {
    @HttpGet
    global static String doGet() {
        RestRequest req = RestContext.request;
        String id = req.requestURI.substring(req.requestURI.lastIndexOf('/') + 1);
        RestContext.response.addHeader('X-Seen', id);
        RestContext.response.statusCode = 200;
        RestContext.response.responseBody = Blob.valueOf('widget ' + id + ' q=' + req.params.get('q'));
        return 'got ' + id;
    }

    @HttpPost
    global static Id doPost(String name) {
        Account a = new Account(Name = name);
        insert a;
        RestContext.response.statusCode = 201;
        RestContext.response.responseBody = Blob.valueOf(RestContext.request.requestBody.toString());
        return a.Id;
    }

    @HttpDelete
    global static void doDelete() {
        RestContext.response.statusCode = 204;
    }
}
