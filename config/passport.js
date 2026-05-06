const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      const { id, displayName, emails, photos } = profile;
      const email = emails[0].value;

      try {
        let user = await User.findOne({ googleId: id });

        if (user) {
          return done(null, user);
        }

        user = await User.findOne({ email });

        if (user) {
          user.googleId = id;
          await user.save();
          return done(null, user);
        }

        const newUser = new User({
          googleId: id,
          name: displayName,
          email,
          avatar: photos[0].value,
          isVerified: true,
        });

        await newUser.save();
        done(null, newUser);
      } catch (err) {
        done(err, false);
      }
    }
  )
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  User.findById(id, (err, user) => done(err, user));
});
