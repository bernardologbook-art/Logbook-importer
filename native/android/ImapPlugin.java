package com.pilotlogbook.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Properties;

import javax.mail.Folder;
import javax.mail.Message;
import javax.mail.Session;
import javax.mail.Store;
import javax.mail.search.AndTerm;
import javax.mail.search.ComparisonTerm;
import javax.mail.search.ReceivedDateTerm;
import javax.mail.search.SearchTerm;
import javax.mail.search.BodyTerm;

/** Read-only IMAP reader (used for iCloud Mail). Returns raw messages as base64. */
@CapacitorPlugin(name = "Imap")
public class ImapPlugin extends Plugin {

    @PluginMethod
    public void fetch(final PluginCall call) {
        final String host = call.getString("host");
        final int port = call.getInt("port", 993);
        final String user = call.getString("user");
        final String pass = call.getString("password");
        final String since = call.getString("since"); // YYYY-MM-DD
        if (host == null || user == null || pass == null || since == null) {
            call.reject("Missing parameters");
            return;
        }
        new Thread(() -> {
            Store store = null;
            Folder inbox = null;
            try {
                Properties p = new Properties();
                p.put("mail.store.protocol", "imaps");
                p.put("mail.imaps.ssl.enable", "true");
                p.put("mail.imaps.peek", "true"); // never mark mail as read
                p.put("mail.imaps.connectiontimeout", "15000");
                p.put("mail.imaps.timeout", "60000");
                Session session = Session.getInstance(p);
                store = session.getStore("imaps");
                store.connect(host, port, user, pass);
                inbox = store.getFolder("INBOX");
                inbox.open(Folder.READ_ONLY);
                Date d = new SimpleDateFormat("yyyy-MM-dd").parse(since);
                SearchTerm term = new AndTerm(new ReceivedDateTerm(ComparisonTerm.GE, d), new BodyTerm("FlightNumber"));
                Message[] found = inbox.search(term);
                int start = Math.max(0, found.length - 150);
                JSArray out = new JSArray();
                for (int i = start; i < found.length; i++) {
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    found[i].writeTo(bo);
                    if (bo.size() > 3_000_000) continue;
                    out.put(android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP));
                }
                JSObject res = new JSObject();
                res.put("messages", out);
                call.resolve(res);
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? e.toString() : e.getMessage());
            } finally {
                try { if (inbox != null && inbox.isOpen()) inbox.close(false); } catch (Exception ignored) {}
                try { if (store != null) store.close(); } catch (Exception ignored) {}
            }
        }).start();
    }
}
