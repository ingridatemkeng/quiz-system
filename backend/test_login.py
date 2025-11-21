#ce fichier teste la connexion de l'utilisateur admin et la validité de son mot de passe
from app import app, db
from models import User

# Tester la connexion
with app.app_context():
    print("\n" + "="*60)
    print("TEST DE CONNEXION - DIAGNOSTIC COMPLET")
    print("="*60 + "\n")
    
    # Récupérer l'utilisateur admin
    admin = User.query.filter_by(username='admin').first()
    
    if not admin:
        print("❌ ERREUR : Utilisateur 'admin' introuvable")
    else:
        print("✅ Utilisateur trouvé")
        print(f"   - Username : {admin.username}")
        print(f"   - Email    : {admin.email}")
        print(f"   - Rôle     : {admin.role}")
        print(f"   - Hash     : {admin.password[:50]}...\n")
        
        # Tester plusieurs mots de passe
        test_passwords = ["admin123", "admin", "Admin123", "ADMIN123"]
        
        for pwd in test_passwords:
            is_valid = admin.check_password(pwd)
            status = "✅ CORRECT" if is_valid else "❌ INCORRECT"
            print(f"{status} : Mot de passe '{pwd}'")
        
        print("\n" + "-"*60)
        
        # Si aucun ne fonctionne, réinitialiser
        if not admin.check_password("admin123"):
            print("⚠️  Le mot de passe 'admin123' ne fonctionne pas")
            print("🔧 Réinitialisation du mot de passe...\n")
            
            admin.set_password("admin123")
            db.session.commit()
            
            # Re-tester
            if admin.check_password("admin123"):
                print("✅ SUCCÈS : Mot de passe réinitialisé à 'admin123'")
                print(f"   Nouveau hash : {admin.password[:50]}...")
            else:
                print("❌ ÉCHEC : Problème avec bcrypt")
        else:
            print("✅ Le mot de passe 'admin123' fonctionne correctement !")
    
    print("\n" + "="*60 + "\n")