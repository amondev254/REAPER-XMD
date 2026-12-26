FROM quay.io/qasimtech/reaper-xmd:latest

WORKDIR /root/reaper-xmd

RUN git clone https://github.com/amondev254/REAPER-XMD . && \
    npm install

EXPOSE 5000

CMD ["npm", "start"]
