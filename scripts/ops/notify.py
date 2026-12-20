"""SMTP credentials and event text arrive over a private pipe."""
import json
import smtplib
import ssl
import sys
from email.message import EmailMessage

try:
    request = json.load(sys.stdin)
    msg = EmailMessage()
    msg["To"] = request["recipient"]
    msg["From"] = "Folio monitoring <" + request["sender"] + ">"
    msg["Subject"] = "Folio monitoring — " + request["kind"]
    msg.set_content("\n".join(request["lines"]) + "\n\nCheck the private FolioOps status log on your Mac.")
    with smtplib.SMTP("smtp-relay.brevo.com", 587, timeout=20) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(request["login"], request["key"])
        if smtp.send_message(msg):
            sys.exit(1)
except Exception:
    sys.exit(1)
