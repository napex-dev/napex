@IsTest
private class Tst_Rest {
    @IsTest
    static void getThroughContext() {
        RestRequest req = new RestRequest();
        RestResponse res = new RestResponse();
        req.requestURI = '/services/apexrest/RestWidgets/42';
        req.httpMethod = 'GET';
        req.addParameter('q', 'blue');
        RestContext.request = req;
        RestContext.response = res;
        String result = Rest_Widgets.doGet();
        System.assertEquals('got 42', result);
        System.assertEquals(200, res.statusCode);
        System.assertEquals('widget 42 q=blue', res.responseBody.toString());
        System.assertEquals('42', res.headers.get('X-Seen'));
        System.assert(RestContext.response === res);
    }

    @IsTest
    static void postBody() {
        RestRequest req = new RestRequest();
        req.requestBody = Blob.valueOf('{"name":"n"}');
        req.httpMethod = 'POST';
        RestContext.request = req;
        RestContext.response = new RestResponse();
        Id created = Rest_Widgets.doPost('Rest Co');
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'Rest Co' AND Id = :created]);
        System.assertEquals(201, RestContext.response.statusCode);
        System.assertEquals('{"name":"n"}', RestContext.response.responseBody.toString());
    }

    @IsTest
    static void noContext() {
        try {
            Rest_Widgets.doDelete();
            System.assert(false, 'expected an exception');
        } catch (NullPointerException e) {
            System.assertEquals('Attempt to de-reference a null object', e.getMessage());
        }
    }

    @IsTest
    static void contextDoesNotLeakIntoNextMethod() {
        System.assertEquals(null, RestContext.request);
        System.assertEquals(null, RestContext.response);
    }
}
